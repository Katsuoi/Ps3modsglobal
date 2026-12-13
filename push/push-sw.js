"use strict";
var BRAND_IMAGE="/imagens/Preview.jpg";
function safeImage(value){
 if(typeof value!=="string"||!value.trim())return "";
 try{var url=new URL(value,self.location.origin);return url.protocol==="https:"||url.origin===self.location.origin?url.href:"";}catch(e){return "";}
}
self.addEventListener("push",function(event){
 var data={title:"Jogos Mods Global",body:"Há uma novidade esperando por você.",url:"/"};
 try{if(event.data){var incoming=event.data.json();if(incoming&&typeof incoming==="object")data=Object.assign(data,incoming);}}catch(e){}
 var image=safeImage(data.image||data.imageUrl||data.cover||data.coverImage);
 var options={
  body:typeof data.body==="string"&&data.body.trim()?data.body:"Há uma novidade esperando por você.",
  icon:BRAND_IMAGE,
  badge:BRAND_IMAGE,
  data:{url:typeof data.url==="string"&&data.url.charAt(0)==="/"?data.url:"/"},
  renotify:false,
  timestamp:data.createdAt?new Date(data.createdAt).getTime():Date.now()
 };
 // Chrome/Android may show this larger image when the notification is expanded.
 if(image)options.image=image;
 if(data.tag)options.tag=String(data.tag);
 event.waitUntil(self.registration.showNotification(
  typeof data.title==="string"&&data.title.trim()?data.title:"Jogos Mods Global",
  options
 ));
});
self.addEventListener("notificationclick",function(event){
 event.notification.close();
 var url=event.notification.data&&event.notification.data.url||"/";
 event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(function(list){
  for(var i=0;i<list.length;i++){if("focus"in list[i]){list[i].navigate(url);return list[i].focus();}}
  return clients.openWindow(url);
 }));
});
