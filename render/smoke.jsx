import React,{Suspense,useMemo} from "react";
import {AbsoluteFill,Composition,registerRoot,staticFile,useCurrentFrame} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import {useLoader} from "@react-three/fiber";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {Box3,Vector3} from "three";
const Asset=()=>{
 const gltf=useLoader(GLTFLoader,staticFile("test-model.glb"));
 const {obj,scale,center}=useMemo(()=>{
  const obj=gltf.scene.clone(true);obj.updateMatrixWorld(true);
  const box=new Box3().setFromObject(obj);
  const size=box.getSize(new Vector3());
  const largest=Math.max(size.x,size.y,size.z);
  if(!Number.isFinite(largest)||largest<=0) throw new Error("Empty model");
  return {obj,scale:2/largest,center:box.getCenter(new Vector3())};
 },[gltf]);
 const frame=useCurrentFrame();
 return <group rotation={[0,frame*Math.PI/24,0]}><group scale={scale}><group position={[-center.x,-center.y,-center.z]}><primitive object={obj}/></group></group></group>;
};
const Baseline=()=>{const f=useCurrentFrame();return <mesh rotation={[f/20,f/15,0]}><boxGeometry args={[1.3,1.3,1.3]}/><meshStandardMaterial color="#c88748"/></mesh>;};
const Scene=({asset})=><AbsoluteFill style={{backgroundColor:"#222936"}}><ThreeCanvas width={360} height={640} camera={{position:[3,2,4],fov:42}}><ambientLight intensity={1.5}/><directionalLight position={[4,5,3]} intensity={3}/><Suspense fallback={null}>{asset?<Asset/>:<Baseline/>}</Suspense></ThreeCanvas></AbsoluteFill>;
const Root=()=> <><Composition id="SketchfabGLB" component={Scene} defaultProps={{asset:true}} width={360} height={640} fps={24} durationInFrames={24}/><Composition id="RendererBaseline" component={Scene} defaultProps={{asset:false}} width={360} height={640} fps={24} durationInFrames={24}/></>;
registerRoot(Root);
