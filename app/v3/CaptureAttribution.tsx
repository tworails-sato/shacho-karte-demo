"use client";
import {useEffect} from "react";
import {captureAttribution} from "./usage-client";
export default function CaptureAttribution(){
  useEffect(()=>{captureAttribution();},[]);
  return null;
}
