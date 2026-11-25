/* Radio SRT Player — no build step or external JavaScript dependencies. */
(function () {
  "use strict";

  function parseTime(stamp) {
    const match = /^(\d+):(\d{2}):(\d{2})[,.](\d{3})$/.exec(stamp);
    if (!match || Number(match[2]) > 59 || Number(match[3]) > 59) throw new Error("无效的 SRT 时间戳");
    const result = Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) + Number(match[4]) / 1000;
    if (!Number.isFinite(result)) throw new Error("SRT 时间戳超出范围");
    return result;
  }

  function parseSRT(source) {
    const normalized = String(source).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
    if (!normalized) throw new Error("字幕文件为空");
    const cues = [];
    for (const block of normalized.split(/\n[ \t]*\n+/)) {
      const lines = block.trim().split("\n");
      if (/^\d+$/.test(lines[0].trim())) lines.shift();
      const timing = /^(\d+:\d{2}:\d{2}[,.]\d{3})\s*-->\s*(\d+:\d{2}:\d{2}[,.]\d{3})(?:\s+.*)?$/.exec((lines.shift() || "").trim());
      if (!timing) throw new Error("字幕时间行格式不正确");
      const start = parseTime(timing[1]);
      const end = parseTime(timing[2]);
      if (end <= start) throw new Error("字幕结束时间必须晚于开始时间");
      const text = lines.join("\n").trim();
      if (text) cues.push({start, end, text});
    }
    cues.sort((a, b) => a.start - b.start);
    if (!cues.length) throw new Error("没有可显示的字幕片段");
    let maximum = 0;
    for (const cue of cues) cue.maxEnd = maximum = Math.max(maximum, cue.end);
    return cues;
  }

  function cueAt(cues, seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return -1;
    let low = 0, high = cues.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (cues[middle].start <= seconds) low = middle + 1;
      else high = middle;
    }
    for (let index = low - 1; index >= 0; index -= 1) {
      if (seconds < cues[index].end) return index;
      if (index === 0 || cues[index - 1].maxEnd <= seconds) break;
    }
    return -1;
  }

  function clock(seconds) {
    const whole = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(whole / 3600);
    const minutes = Math.floor(whole / 60) % 60;
    const parts = [minutes, whole % 60].map(n => String(n).padStart(2, "0"));
    return (hours ? hours + ":" : "") + parts.join(":");
  }

  const players = new Set();
  class Player {
    constructor(root) {
      this.root = root;
      this.audio = root.querySelector("audio");
      this.list = root.querySelector("[data-captions]");
      this.status = root.querySelector("[data-status]");
      this.follow = root.querySelector("[data-follow]");
      this.toggle = root.querySelector("[data-play-toggle]");
      this.retry = root.querySelector("[data-retry]");
      this.cues = []; this.rows = []; this.active = -1; this.frame = null;
      this.loadId = 0; this.pendingSeek = null;
      players.add(this);
      root.querySelectorAll("[data-seek]").forEach(button => {
        button.addEventListener("click", () => this.seekTo(this.audio.currentTime + Number(button.dataset.seek)));
      });
      this.toggle.addEventListener("click", () => {
        if (this.audio.paused) this.play(); else this.audio.pause();
      });
      root.querySelector("[data-speed]").addEventListener("change", event => {
        this.audio.playbackRate = Number(event.target.value);
      });
      this.follow.addEventListener("change", () => { if (this.follow.checked) this.scrollCurrent(); });
      this.retry.addEventListener("click", () => this.loadCaptions());
      this.audio.addEventListener("play", () => {
        for (const player of players) if (player !== this) player.audio.pause();
        this.toggle.textContent = "暂停";
        this.tick();
      });
      this.audio.addEventListener("pause", () => { this.toggle.textContent = "播放"; this.stopTick(); this.refresh(); });
      this.audio.addEventListener("ended", () => { this.toggle.textContent = "重播"; this.stopTick(); this.refresh(); });
      for (const event of ["timeupdate", "seeking", "seeked", "ratechange", "loadedmetadata"]) {
        this.audio.addEventListener(event, () => this.refresh());
      }
      this.audio.addEventListener("loadedmetadata", () => {
        if (this.pendingSeek) {
          const pending = this.pendingSeek; this.pendingSeek = null;
          this.seekTo(pending.time, pending.play);
        }
      });
      this.audio.addEventListener("error", () => { this.status.textContent = "音频无法加载，请检查录音文件链接。"; });
      document.addEventListener("visibilitychange", () => this.refresh());
      this.loadCaptions();
    }

    async loadCaptions() {
      const loadId = ++this.loadId;
      this.retry.hidden = true;
      this.status.textContent = "正在加载字幕…";
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20000);
      try {
        const response = await fetch(this.root.dataset.srtUrl, {signal: controller.signal});
        if (!response.ok) throw new Error("HTTP " + response.status);
        const cues = parseSRT(await response.text());
        if (loadId !== this.loadId) return;
        this.cues = cues;
        this.render();
        this.status.textContent = cues.length + " 段文字 · 点击片段可跳转播放";
        this.refresh();
      } catch (error) {
        if (loadId !== this.loadId) return;
        this.status.textContent = "字幕加载失败，音频仍可单独播放。请检查 SRT 链接后重试。";
        this.retry.hidden = false;
      } finally { clearTimeout(timeout); }
    }

    render() {
      this.list.replaceChildren(); this.rows = []; this.active = -1;
      for (const [index, cue] of this.cues.entries()) {
        const row = document.createElement("li");
        const button = document.createElement("button");
        const time = document.createElement("span");
        const text = document.createElement("span");
        button.type = "button"; button.className = "rp-cue";
        button.setAttribute("aria-label", "从 " + clock(cue.start) + " 播放：" + cue.text);
        time.className = "rp-cue-time"; time.textContent = clock(cue.start);
        text.className = "rp-cue-text"; text.textContent = cue.text;
        button.append(time, text); row.append(button); row.dataset.cue = String(index);
        button.addEventListener("click", () => this.seekTo(cue.start, true));
        this.list.append(row); this.rows.push(row);
      }
    }

    play() {
      this.audio.play().catch(() => { this.status.textContent = "未能开始播放，请点击音频控件重试。"; });
    }

    seekTo(time, play = false) {
      if (!Number.isFinite(time)) return;
      if (this.audio.readyState === 0) {
        this.pendingSeek = {time, play};
        this.audio.load();
        return;
      }
      const maximum = Number.isFinite(this.audio.duration) ? this.audio.duration : Infinity;
      this.audio.currentTime = Math.min(maximum, Math.max(0, time));
      this.refresh();
      if (play) this.play();
    }

    refresh() {
      const index = this.audio.ended ? -1 : cueAt(this.cues, this.audio.currentTime);
      if (index === this.active) return;
      if (this.active >= 0 && this.rows[this.active]) {
        this.rows[this.active].classList.remove("is-current");
        this.rows[this.active].firstElementChild.removeAttribute("aria-current");
      }
      this.active = index;
      if (index >= 0 && this.rows[index]) {
        this.rows[index].classList.add("is-current");
        this.rows[index].firstElementChild.setAttribute("aria-current", "true");
        if (this.follow.checked) this.scrollCurrent();
      }
    }

    scrollCurrent() {
      const row = this.rows[this.active];
      if (!row) return;
      const frame = this.list.getBoundingClientRect();
      const bounds = row.getBoundingClientRect();
      if (bounds.top >= frame.top && bounds.bottom <= frame.bottom) return;
      const top = this.list.scrollTop + bounds.top - frame.top - (this.list.clientHeight - row.offsetHeight) / 2;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.list.scrollTo({top, behavior: reduced ? "auto" : "smooth"});
    }

    tick() {
      this.stopTick();
      const update = () => {
        this.refresh();
        if (!this.audio.paused && !this.audio.ended) this.frame = requestAnimationFrame(update);
        else this.frame = null;
      };
      update();
    }

    stopTick() { if (this.frame !== null) cancelAnimationFrame(this.frame); this.frame = null; }
  }

  function init() {
    document.querySelectorAll("[data-radio-player]").forEach(root => {
      if (root.dataset.radioReady === "true") return;
      root.dataset.radioReady = "true";
      root.radioSrtPlayer = new Player(root);
    });
  }

  if (typeof module !== "undefined" && module.exports) module.exports = {parseSRT, cueAt, clock};
  if (typeof document === "undefined") return;
  if (window.RadioSrtPlayer) { window.RadioSrtPlayer.init(); return; }
  window.RadioSrtPlayer = {parseSRT, cueAt, clock, init};
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once: true});
  else init();
})();
