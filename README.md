# 中文博客

Jekyll 源码发布分支为 `gh-pages`，首选地址为 https://dustincys.github.io/cn/。
门户仓库为 [dustincys.github.com](https://github.com/dustincys/dustincys.github.com)。

## 构建与检查

使用 Ruby 3.3 和 Bundler：

```sh
bundle install
bundle exec jekyll serve --host 127.0.0.1
# 打开 http://127.0.0.1:4000/cn/
```

提交前检查：

```sh
bundle exec jekyll build --safe
python3 scripts/check_site.py _site
```

`Gemfile.lock` 固定构建依赖；Jekyll、Kramdown、GFM 和 feed 的版本与本次核对的 GitHub Pages 构建版本一致。`url` 只写协议与主机，`baseurl` 为 `/cn`。主题资源使用 `relative_url`，站内导航与 feed 使用 `absolute_url`；两者均只添加一次 `/cn`。

## 文件与资源约定

- `_posts/` 保存文章，`_layouts/` 只组合模板；导航、页头、作者信息和浮动按钮在 `_includes/` 中共用。
- `media/` 保存博客实际使用的 CSS、jQuery、Fancybox 和 Slick。`assets/` 保存本站脚本与广播字幕播放器。jQuery 全站只加载一次，Slick 仅在轮播页加载；布局检测播放器标记后统一加载一份广播播放器 CSS/JS，多段录音不重复加载。
- 门户只共享同源的 `/favicon.ico` 和 `/fontmin/` 中的字体，博客不再读取门户的 CSS/JS；修改字体时只需维护门户的一份文件。字体地址不要写成绝对的 github.io 地址：保留自定义域名时，跨域 301 跳转会导致浏览器拒绝加载。
- 图片与录音的 `https://media.yanshuo.site/...` 地址保持原样。
- MathJax 直接使用原有版本 2.7.1 的完整 CDN 发行目录，省去仓库中仅作跳转的旧加载器；Font Awesome 和 Source Han 字体继续使用原有外部来源。
- `/feed.xml` 为主 Atom 订阅源；保留 `/feed/` 的 RSS 内容兼容已有订阅者。因此不能将其改为 HTML 跳转或直接删除。
- `notes/` 保留原有个人笔记；`scripts/` 保存维护检查。这些目录、构建缓存和依赖文件均不发布。

## 域名与部署顺序

源码优先链接 `dustincys.github.io`，当前自定义域名绑定仍保留。只替换链接不会解除 GitHub Pages 的域名跳转；以后切换主地址需另行修改门户 Pages 的 Custom domain 和 `CNAME`。图片代理子域名的配置独立保留。

两个仓库分开部署时，先合并并确认中文站构建成功、`/cn/media/css/cnstyle.css` 可访问，再合并门户的重复资源清理。这样旧部署仍能使用门户资源直到中文站迁移完成。文章正文、文章元数据、永久链接、评论的 pathname 映射以及历史图片链接均不在本次清理中改写。
