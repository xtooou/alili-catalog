// 由 editor-assets/scripts/02-fetch-filters.js 生成，勿手改
// 绑定：binding0 = uniform / binding1 = sampler / binding2 = 输入纹理
struct Uniforms {
    resolution: vec2<f32>,
    intensity: f32,
    lineDensity: f32,
    strength: f32,
    grille: f32,
    curvature: f32,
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
    var p = uv;
    if (u.curvature > 0.001) {
        let d = (uv - vec2<f32>(0.5)) * 2.0;
        let r2 = dot(d, d);
        p = vec2<f32>(0.5) + d * (1.0 + r2 * u.curvature) * 0.5;
        if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) {
            return vec4<f32>(0.0, 0.0, 0.0, 1.0);
        }
    }
    var c = texelAt(p);
    let scan = 0.5 + 0.5 * sin(p.y * u.lineDensity * 6.2831853);
    c = vec4<f32>(c.rgb * (1.0 - scan * u.strength), c.a);
    let col = i32(p.x * max(u.resolution.x, 1.0)) % 3;
    var mask = vec3<f32>(1.0);
    if (col == 0) {
        mask = vec3<f32>(1.0, 1.0 - u.grille * 0.5, 1.0 - u.grille * 0.5);
    } else if (col == 1) {
        mask = vec3<f32>(1.0 - u.grille * 0.5, 1.0, 1.0 - u.grille * 0.5);
    } else {
        mask = vec3<f32>(1.0 - u.grille * 0.5, 1.0 - u.grille * 0.5, 1.0);
    }
    let outC = vec4<f32>(c.rgb * mask, c.a);
    return mix(texelAt(uv), outC, clamp(u.intensity, 0.0, 1.0));
}
