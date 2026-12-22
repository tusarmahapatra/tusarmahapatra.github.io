(function(){
'use strict';
var root=document.documentElement;
var reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function $(s,r){return (r||document).querySelector(s)}
function css(v){return getComputedStyle(root).getPropertyValue(v).trim()}

/* hyderabad clock */
var clockEl=$('#clock');
var fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',hour12:false});
function tick(){clockEl.textContent=fmt.format(new Date())+' IST'}
tick();setInterval(tick,20000);

/* day / night, with the pull chain */
function setTheme(t){root.dataset.theme=t;localStorage.setItem('theme',t);drawSky()}
function toggleTheme(){setTheme(root.dataset.theme==='night'?'day':'night')}
(function(){
  var chain=$('#chain'),y0=0,drag=false,pull=0;
  function set(px){pull=px;chain.style.setProperty('--pull',px+'px')}
  /* rubber band: the further you pull, the harder it resists */
  function rubber(d){return 90*(1-Math.exp(-Math.max(0,d)/90))}
  chain.addEventListener('pointerdown',function(e){drag=true;y0=e.clientY;chain.classList.add('pulling');chain.setPointerCapture(e.pointerId)});
  chain.addEventListener('pointermove',function(e){if(drag)set(rubber(e.clientY-y0))});
  function release(go){if(!drag)return;drag=false;chain.classList.remove('pulling');
    var pulled=pull;set(0);if(go&&(pulled>28||pulled<3))toggleTheme()}
  chain.addEventListener('pointerup',function(){release(true)});
  chain.addEventListener('pointercancel',function(){release(false)});
  chain.addEventListener('keydown',function(e){if(e.key!=='Enter'&&e.key!==' ')return;e.preventDefault();
    set(40);setTimeout(function(){set(0);toggleTheme()},140)});
})();

/* night sky behind the page */
var sky=$('#sky'),sg=sky.getContext('2d'),stars=[],sw=0,sh=0;
function layoutSky(){var d=Math.min(devicePixelRatio||1,2);sw=innerWidth;sh=innerHeight;sky.width=sw*d;sky.height=sh*d;sg.setTransform(d,0,0,d,0,0);
  stars=[];var n=Math.round(sw*sh/9000);for(var i=0;i<n;i++)stars.push({x:Math.random()*sw,y:Math.random()*sh,r:Math.random()*1.3+.3,p:Math.random()*6.28,s:Math.random()*.0015+.0005});drawSky()}
function drawSky(t){
  if(root.dataset.theme!=='night'){return}
  t=t||0;sg.clearRect(0,0,sw,sh);
  stars.forEach(function(s){var a=.45+.45*Math.sin(t*s.s+s.p);sg.fillStyle='rgba(233,235,247,'+a.toFixed(2)+')';sg.beginPath();sg.arc(s.x,s.y,s.r,0,6.283);sg.fill()});
}
function skyLoop(t){if(root.dataset.theme==='night')drawSky(t);requestAnimationFrame(skyLoop)}
layoutSky();addEventListener('resize',layoutSky);
if(!reduced)requestAnimationFrame(skyLoop);

/* the big dipper, drawn on the "stars" note */
(function(){
  var P=[[10,25],[40,40],[66,46],[92,56],[96,88],[150,92],[158,56]];
  var line=P.map(function(p){return p.join(',')}).join(' ')+' '+P[3].join(',');
  $('.dipper').innerHTML='<svg viewBox="0 0 200 110" role="img" aria-label="The Big Dipper"><polyline points="'+line+'"/>'+P.map(function(p,i){return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(i===0||i===3?3.2:2.4)+'"/>'}).join('')+'</svg>';
})();

/* "how it thinks" */
(function(){
  var cases=[
    {route:[1,0,1,1],
     t:['This is about the person\u2019s own leave balance. That\u2019s in their records, not in a document.','Not needed for this one.','A benefits tool looks up the balance, scoped to the person asking.','The reply is written from that result alone.']},
    {route:[1,1,0,1],
     t:['This asks what a plan covers. That\u2019s written down in the policy documents.','Search runs across the plan documents and pulls out the relevant passages.','Not needed for this one.','The reply uses those passages and says where it found them. If they don\u2019t say, it says that.']},
    {route:[1,1,1,1],
     t:['Two questions in one: the carry-forward rule, and this person\u2019s own balance.','The rule comes from the policy documents first.','Then the balance comes from their records, so the rule can be applied to a real number.','The reply combines both: the rule, worked out on their own number.']}
  ];
  var tabs=Array.prototype.slice.call(document.querySelectorAll('.asks button'));
  var steps=Array.prototype.slice.call(document.querySelectorAll('.step'));
  var timers=[];
  steps.forEach(function(s){s.classList.add('idle')});
  function show(i){
    timers.forEach(clearTimeout);timers=[];
    tabs.forEach(function(b,k){b.setAttribute('aria-selected',k===i)});
    var c=cases[i];
    steps.forEach(function(s){s.classList.remove('on','idle');s.querySelector('p').textContent=''});
    steps.forEach(function(s,k){
      var go=function(){s.querySelector('p').textContent=c.t[k];if(c.route[k])s.classList.add('on')};
      if(reduced)go();else timers.push(setTimeout(go,k*650));
    });
  }
  tabs.forEach(function(b,i){b.addEventListener('click',function(){show(i)})});
  var seen=false;
  new IntersectionObserver(function(es,o){if(es[0].isIntersecting&&!seen){seen=true;o.disconnect();show(2)}},{threshold:.5}).observe($('.router'));
})();

/* sound */
var AC=null;
function audio(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume();return AC}
addEventListener('pointerdown',audio,{once:true,passive:true});

/* guitar */
(function(){
  var c=$('#gt'),g=c.getContext('2d'),w=0,h=0,busy=false,last=null;
  var hz=[82.41,110,146.83,196,246.94,329.63].map(function(f){return f*2});
  var S=hz.map(function(){return{a:0}}),buf={};
  function size(){var r=c.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);w=r.width;h=r.height;c.width=w*d;c.height=h*d;g.setTransform(d,0,0,d,0,0);paint(0)}
  function ys(i){return h*(.12+.76*i/5)}
  function sound(i){var x=AC;if(!x)return;
    if(!buf[i]){var sr=x.sampleRate,n=sr*1.8|0,b=x.createBuffer(1,n,sr),d=b.getChannelData(0),p=Math.round(sr/hz[i]),r=[],k;
      for(k=0;k<p;k++)r[k]=Math.random()*2-1;
      for(k=0;k<n;k++){var v=r[k%p];d[k]=v;r[k%p]=.5*(v+r[(k+1)%p])*.996}buf[i]=b}
    var s=x.createBufferSource(),gn=x.createGain();s.buffer=buf[i];gn.gain.value=.28;s.connect(gn);gn.connect(x.destination);s.start()}
  function pluck(i){S[i].a=1;sound(i);if(!busy&&!reduced){busy=true;requestAnimationFrame(frame)}else paint(0)}
  function paint(t){g.clearRect(0,0,w,h);var live=false,ink=css('--ink');
    S.forEach(function(s,i){var y=ys(i),amp=s.a*h*.06;g.strokeStyle=ink;g.lineWidth=.8+(5-i)*.28;g.globalAlpha=.75;g.beginPath();
      for(var x=0;x<=w;x+=3){var yy=y+Math.sin(x/w*Math.PI)*amp*Math.sin(t*(.045+i*.012)+x*.012);x?g.lineTo(x,yy):g.moveTo(x,yy)}g.stroke();
      if(s.a>.004){s.a*=.965;live=true}else s.a=0});
    g.globalAlpha=1;return live}
  function frame(t){if(paint(t))requestAnimationFrame(frame);else busy=false}
  c.addEventListener('pointermove',function(e){var y=e.clientY-c.getBoundingClientRect().top;
    if(last!==null)for(var i=0;i<6;i++){var s=ys(i);if((last<s)!==(y<s))pluck(i)}last=y});
  c.addEventListener('pointerleave',function(){last=null});
  c.addEventListener('pointerdown',function(){audio();for(var i=0;i<6;i++)(function(i){setTimeout(function(){pluck(i)},i*45)})(i)});
  size();addEventListener('resize',size);
})();

/* piano */
(function(){
  var K=$('#keys'),sem=[0,2,4,5,7,9,11,12,14,16,17,19,21,23],black={0:1,1:1,3:1,4:1,5:1,7:1,8:1,10:1,11:1,12:1},h='';
  for(var i=0;i<14;i++)h+='<div class="k" data-s="'+sem[i]+'"></div>';
  for(var b in black)h+='<div class="bk" data-s="'+(sem[+b]+1)+'" style="left:'+((+b+1)/14*100)+'%"></div>';
  K.innerHTML=h;
  var whites=K.querySelectorAll('.k');
  function tone(s){var x=AC;if(!x)return;var f=261.63*Math.pow(2,s/12),t=x.currentTime,g=x.createGain();
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.2,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+1.4);g.connect(x.destination);
    [['triangle',1,1],['sine',2,.3]].forEach(function(o){var q=x.createOscillator(),gg=x.createGain();q.type=o[0];q.frequency.value=f*o[1];gg.gain.value=o[2];q.connect(gg);gg.connect(g);q.start(t);q.stop(t+1.5)})}
  function press(el){el.classList.add('on');setTimeout(function(){el.classList.remove('on')},170);tone(+el.dataset.s)}
  K.addEventListener('pointerdown',function(e){if(e.target.dataset.s){audio();press(e.target)}});
  K.addEventListener('pointerover',function(e){if(e.target.dataset.s&&AC&&e.pointerType==='mouse')press(e.target)});
  var map='asdfghjkl;';
  addEventListener('keydown',function(e){if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
    var i=map.indexOf(e.key.toLowerCase());if(i<0||/input|textarea/i.test(e.target.tagName))return;audio();press(whites[i])});
})();
})();
