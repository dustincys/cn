---
title: 博文标签
layout: page
matheq: yes
---

<div id='tag_cloud'>
{% for tag in site.tags %}
<a href="#{{ tag[0] }}" title="{{ tag[0] }}" rel="{{ tag[1].size }}">{{ tag[0] }}</a>
{% endfor %}
</div>

<ul class="listing">
{% for tag in site.tags %}
  <li class="listing-seperator" id="{{ tag[0] }}">{{ tag[0] }}</li>
{% for post in tag[1] %}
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
