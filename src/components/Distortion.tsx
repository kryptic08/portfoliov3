```tsx
uniform sampler2D uDisplacement;
uniform sampler2D uTexture1;
uniform sampler2D uTexture2;

varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  vec4 displacement = texture2D(uDisplacement, uv);
  float displacementFactor = displacement.r;

  vec2 distortedUv1 = vec2(uv.x + displacementFactor * 0.5, uv.y);
  vec2 distortedUv2 = vec2(uv.x - displacementFactor * 0.5, uv.y);

  vec4 color1 = texture2D(uTexture1, distortedUv1);
  vec4 color2 = texture2D(uTexture2, distortedUv2);

  gl_FragColor = mix(color1, color2, displacementFactor);
}
```;
