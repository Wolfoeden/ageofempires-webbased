"use client";
import {useEffect} from 'react';
export default function Realm(){
 useEffect(()=>{window.location.replace('/welt.html'+window.location.search)},[]);
 return <main><a href="/welt.html">Ins Flusstal</a></main>
}
