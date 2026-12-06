(function ($) {
  'use strict';

  $(function () { $('.fancybox').fancybox(); });

  (new GoTop()).init({
    nodeId: 'go-top',
    distanceToBottom: 125,
    hideRegionHeight: 130,
    text: '<i class="fa fa-angle-double-up fa-2x"></i>'
  });

  var button = document.getElementById('showRightPush');
  var menu = document.getElementById('cbp-spmenu-s1');
  var container = document.getElementById('container');
  if (!button || !menu || !container) return;

  function setMenu(open) {
    button.classList.toggle('active', open);
    button.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('cbp-spmenu-push-toleft', open);
    menu.classList.toggle('cbp-spmenu-open', open);
  }

  function setWideMenu(open) {
    menu.classList.toggle('cbp-bigpage', open);
    container.classList.toggle('ccbp-bigpage', open && $(container).offset().left < 240);
  }

  button.addEventListener('click', function () {
    setMenu(!menu.classList.contains('cbp-spmenu-open'));
  });
  document.addEventListener('click', function (event) {
    if (event.target.closest('#showRightPush, #cbp-spmenu-s1')) return;
    setMenu(false);
    setWideMenu(false);
  });
  document.addEventListener('keydown', function (event) {
    if (event.target !== document.body) return;
    if (event.keyCode === 77) setWideMenu(!menu.classList.contains('cbp-bigpage'));
  });
})(jQuery);
