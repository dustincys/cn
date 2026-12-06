/* Floating controls, based on mg12's GoTop (2012, http://www.neoease.com/).
 * Keep the existing GoTop/Bars/Share/Comment API; share positioning and events.
 */
(function ($) {
  'use strict';

  function control(defaultId, href, click, isTop) {
    function FloatingControl() {}
    FloatingControl.prototype.init = function (options) {
      var config = $.extend({nodeId: defaultId, distanceToBottom: 60,
        hideRegionHeight: 130, text: ''}, options);
      var link = $('<a>').attr({id: config.nodeId, href: href}).html(config.text);
      link.css({position: 'fixed', textDecoration: 'none', left: '50%', marginLeft: '435px'});
      if (isTop) link.hide();
      link.appendTo('body').on('click', click);

      function position() {
        link.css('top', ($(window).height() - config.distanceToBottom) + 'px');
      }
      $(window).on('resize', position).on('scroll', function () {
        var hidden = $(document).scrollTop() <= config.hideRegionHeight;
        if (hidden) link.stop(true, true).hide();
        else link.stop(true, true).fadeIn();
        if (isTop) $('.headline').toggle(hidden);
      });
      position();
    };
    return FloatingControl;
  }

  window.GoTop = control('go-top', '#', function () { $('.headline').show(); }, true);
  window.Bars = control('bars', '#', function (event) {
    event.preventDefault();
    $('.headline').toggle();
  });
  // Retain this anchor for old bookmarks and the post's author/license details.
  window.Share = control('share', '#baidusharebuttons', function () { $('#baidusharebuttons').show(); });
  window.Comment = control('comment', '#comment_thread', function () { $('#comment_thread').show(); });
})(jQuery);
