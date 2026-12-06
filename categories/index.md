---
title: 博文类别
layout: page
matheq: yes
---

<div id='tag_cloud'>
{% for cat in site.categories %}
<a href="#{{ cat[0] }}" title="{{ cat[0] }}" rel="{{ cat[1].size }}">{{ cat[0] }} ({{ cat[1].size }})</a>
{% endfor %}
</div>

<ul class="listing">
{% for cat in site.categories %}
  <li class="listing-seperator" id="{{ cat[0] }}">{{ cat[0] }}</li>
{% for post in cat[1] %}
<li class="listing-item">                                                                                             
<div class="item">
<div class="date" > <time datetime="{{ post.date | date:"%Y-%m-%d" }}">{{ post.date | date:"%Y-%m-%d" }}</time></div>
<div class="title" > <a href="{{ post.url | absolute_url }}" title="{{ post.title }}">{{ post.title }}</a></div>
</div>
</li>
{% endfor %}
{% endfor %}
</ul>

<script src="{{ '/media/js/jquery.tagcloud.js' | relative_url }}" type="text/javascript" charset="utf-8"></script>
<script language="javascript">
$.fn.tagcloud.defaults = {
    size: {start: 1, end: 1, unit: 'em'},
      color: {start: '#888888', end: '#0000ff'}
};

$(function () {
    $('#tag_cloud a').tagcloud();
});
</script>
