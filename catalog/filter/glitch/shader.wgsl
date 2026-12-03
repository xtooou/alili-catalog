// 由 editor-assets/scripts/02-fetch-filters.js 生成，勿手改
// 绑定：binding0 = uniform / binding1 = sampler / binding2 = 输入纹理
struct Uniforms {
    resolution: vec2<f32>,
    intensity: f32,
    amount: f32,
    blockSize: f32,
    colorShift: f32,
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
    let res = max(u.resolution, vec2<f32>(1.0));
    let band = floor(uv.y * res.y / max(u.blockSize, 1.0));
    let n = hash21(vec2<f32>(band, u.seed * 3.1 + 7.0));
    var shifted = uv;
    if (n > 0.72) {
        shifted.x = uv.x + (n - 0.86) * u.amount * 0.6;
    }
    let shift = u.colorShift * u.amount / res.x;
    let r = texelAt(shifted + vec2<f32>(shift, 0.0)).r;
    let g = texelAt(shifted).g;
    let b = texelAt(shifted - vec2<f32>(shift, 0.0)).b;
    let outC = vec4<f32>(r, g, b, texelAt(shifted).a);
    return mix(texelAt(uv), outC, clamp(u.intensity, 0.0, 1.0));
}
