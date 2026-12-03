// 由 editor-assets/scripts/02-fetch-filters.js 生成，勿手改
// 绑定：binding0 = uniform / binding1 = sampler / binding2 = 输入纹理
struct Uniforms {
    resolution: vec2<f32>,
    intensity: f32,
    amount: f32,
    grainSize: f32,
    seed: f32,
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
    let grid = uv * max(u.resolution, vec2<f32>(1.0)) / max(u.grainSize, 0.001);
    let n = hash21(floor(grid) + vec2<f32>(u.seed * 13.7, u.seed * 7.3));
    // 暗部颗粒更明显，接近真实胶片的颗粒分布
    let shadowBoost = 1.0 - lumaOf(c.rgb) * 0.7;
    let g = (n - 0.5) * 2.0 * u.amount * shadowBoost * clamp(u.intensity, 0.0, 1.0);
    return vec4<f32>(clamp(c.rgb + g, vec3<f32>(0.0), vec3<f32>(1.0)), c.a);
}
