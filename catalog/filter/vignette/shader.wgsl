// 由 editor-assets/scripts/02-fetch-filters.js 生成，勿手改
// 绑定：binding0 = uniform / binding1 = sampler / binding2 = 输入纹理
struct Uniforms {
    resolution: vec2<f32>,
    intensity: f32,
    amount: f32,
    radius: f32,
    softness: f32,
    color: vec4<f32>,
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
    let c = texelAt(uv);
    let aspect = max(u.resolution.x, 1.0) / max(u.resolution.y, 1.0);
    let d = length((uv - vec2<f32>(0.5)) * vec2<f32>(aspect, 1.0));
    let edge = smoothstep(u.radius, u.radius + max(u.softness, 0.001), d);
    let k = edge * u.amount * clamp(u.intensity, 0.0, 1.0);
    return vec4<f32>(mix(c.rgb, u.color.rgb, k), c.a);
}
