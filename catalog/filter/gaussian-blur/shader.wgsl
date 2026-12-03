// 由 editor-assets/scripts/02-fetch-filters.js 生成，勿手改
// 绑定：binding0 = uniform / binding1 = sampler / binding2 = 输入纹理
struct Uniforms {
    resolution: vec2<f32>,
    intensity: f32,
    radius: f32,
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
    let r = max(u.radius, 0.0);
    if (r < 0.01) {
        return texelAt(uv);
    }
    // 两圈 12 方向采样，旋转对称地近似高斯核（单 pass，比 9x9 快得多）
    var sum = texelAt(uv);
    var wsum = 1.0;
    for (var i: i32 = 0; i < 12; i = i + 1) {
        let a = f32(i) * 0.5235988;
        let dir = vec2<f32>(cos(a), sin(a));
        for (var ring: i32 = 1; ring <= 2; ring = ring + 1) {
            let fr = f32(ring) * 0.5;
            let w = exp(-fr * fr * 3.0);
            sum = sum + texelAt(uv + dir * (r * fr) * px) * w;
            wsum = wsum + w;
        }
    }
    let blurred = sum / wsum;
    return mix(texelAt(uv), blurred, clamp(u.intensity, 0.0, 1.0));
}
