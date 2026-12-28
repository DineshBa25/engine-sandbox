import {ShaderMaterial,type WebGLProgramParametersWithUniforms,type WebGLRenderer} from "three";

// The flight cameras can see centimetre-scale controls and terrain more
// than 14 km away at once. Three's built-in materials handle logarithmic
// depth automatically. Custom shaders (including transparent, depth-tested
// rain and runway lights) must compare against exactly the same depth.
export class SceneShader extends ShaderMaterial {
  override onBeforeCompile(shader:WebGLProgramParametersWithUniforms,renderer:WebGLRenderer){
    if(!renderer.capabilities.logarithmicDepthBuffer || !this.depthTest && !this.depthWrite)return;
    // Evaluate after the material has transformed or instanced its vertex.
    // Wrapping main also covers shaders with early returns.
    const entry=/\bvoid\s+main\s*\(/;
    shader.vertexShader=`#include <logdepthbuf_pars_vertex>
      ${shader.vertexShader.replace(entry,"void sceneVertex(")}
      void main(){
        sceneVertex();
        #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
          vFragDepth = 1.0 + gl_Position.w;
          vIsPerspective = float(projectionMatrix[2][3] == -1.0);
        #endif
      }`;
    shader.fragmentShader=`#include <logdepthbuf_pars_fragment>
      ${shader.fragmentShader.replace(entry,"void sceneFragment(")}
      void main(){
        #include <logdepthbuf_fragment>
        sceneFragment();
      }`;
  }
}
