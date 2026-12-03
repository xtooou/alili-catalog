// 由 editor-assets/scripts/02-fetch-filters.js 生成，勿手改
// 绑定：binding0 = uniform / binding1 = sampler / binding2 = 输入纹理
struct Uniforms {
    resolution: vec2<f32>,
    intensity: f32,
    amount: f32,
}

@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var tex: texture_2d<f32>;

fn texelAt(p: vec2<f32>) -> vec4<f32> {
    return textureSampleLevel(tex, samp, clamp(p, vec2<f32>(0.0), vec2<f32>(1.0)), 0.0);
}

fn hash21(p: vec2<f32>) -> f32 {
    var p3 = fract(vec3<f32>(p.x, p.y, p.x) * 0.1031);
    p3 = p3 + dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

fn lumaOf(c: vec3<f32>) -> f32 {
    return dot(c, vec3<f32>(0.2126, 0.7152, 0.0722));
}

@fragment
fn main(@location(0) uv: vec2<f32>) -> @location(0) vec4<f32> {
    let px = vec2<f32>(1.0) / max(u.resolution, vec2<f32>(1.0));
    let c = texelAt(uv);
    let n = texelAt(uv + vec2<f32>(0.0, -px.y));
    let s = texelAt(uv + vec2<f32>(0.0, px.y));
    let w = texelAt(uv + vec2<f32>(-px.x, 0.0));
    let e = texelAt(uv + vec2<f32>(px.x, 0.0));
    let blur = (n + s + w + e) * 0.25;
    let sharp = c.rgb + (c.rgb - blur.rgb) * u.amount;
    return mix(c, vec4<f32>(clamp(sharp, vec3<f32>(0.0), vec3<f32>(1.0)), c.a), clamp(u.intensity, 0.0, 1.0));
}
