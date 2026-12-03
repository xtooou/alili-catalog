// FilmDissolve — WGSL, generated from https://github.com/gl-transitions/gl-transitions/blob/master/transitions/FilmDissolve.glsl
// Author: gre
// License: MIT
// Description: A cross-dissolve blended in linear light, as light adds up on film: the frame keeps its brightness all the way through and the highlights of each image shine through the other
// Bindings and uniform layout: see the gl-transitions package README

struct Uniforms {
    progress: f32,
    ratio: f32,
    overlap: f32,
    smoothness: f32,
}

@group(0) @binding(2) 
var _from: texture_2d<f32>;
@group(0) @binding(1) 
var _sampler: sampler;
@group(0) @binding(3) 
var _to: texture_2d<f32>;
@group(0) @binding(0) 
var<uniform> uniforms: Uniforms;
var<private> _fragColor: vec4<f32>;
var<private> _uv_1: vec2<f32>;

fn toSrgb(c: ptr<function, vec3<f32>>) -> vec3<f32> {
    var lo: vec3<f32>;
    var hi: vec3<f32>;

    let _e33 = (*c);
    lo = (_e33 * 12.92f);
    let _e35 = (*c);
    hi = ((pow(_e35, vec3<f32>(0.41666666f, 0.41666666f, 0.41666666f)) * 1.055f) - vec3(0.055f));
    let _e40 = lo;
    let _e41 = hi;
    let _e42 = (*c);
    return mix(_e40, _e41, select(vec3<f32>(0f, 0f, 0f), vec3<f32>(1f, 1f, 1f), (_e42 > vec3<f32>(0.0031308f, 0.0031308f, 0.0031308f))));
}

fn toLinear(c_1: ptr<function, vec3<f32>>) -> vec3<f32> {
    var lo_1: vec3<f32>;
    var hi_1: vec3<f32>;

    let _e33 = (*c_1);
    lo_1 = (_e33 / vec3(12.92f));
    let _e36 = (*c_1);
    hi_1 = pow(((_e36 + vec3(0.055f)) / vec3(1.055f)), vec3<f32>(2.4f, 2.4f, 2.4f));
    let _e42 = lo_1;
    let _e43 = hi_1;
    let _e44 = (*c_1);
    return mix(_e42, _e43, select(vec3<f32>(0f, 0f, 0f), vec3<f32>(1f, 1f, 1f), (_e44 > vec3<f32>(0.04045f, 0.04045f, 0.04045f))));
}

fn getToColor(uv: ptr<function, vec2<f32>>) -> vec4<f32> {
    let _e32 = (*uv)[0u];
    let _e34 = (*uv)[1u];
    let _e37 = textureSampleLevel(_to, _sampler, vec2<f32>(_e32, (1f - _e34)), 0f);
    return _e37;
}

fn getFromColor(uv_1: ptr<function, vec2<f32>>) -> vec4<f32> {
    let _e32 = (*uv_1)[0u];
    let _e34 = (*uv_1)[1u];
    let _e37 = textureSampleLevel(_from, _sampler, vec2<f32>(_e32, (1f - _e34)), 0f);
    return _e37;
}

fn transition(uv_2: ptr<function, vec2<f32>>) -> vec4<f32> {
    var a: vec4<f32>;
    var param: vec2<f32>;
    var b: vec4<f32>;
    var param_1: vec2<f32>;
    var t: f32;
    var la: vec3<f32>;
    var param_2: vec3<f32>;
    var lb: vec3<f32>;
    var param_3: vec3<f32>;
    var base: vec3<f32>;
    var alpha: f32;
    var extra: f32;
    var excess: vec3<f32>;
    var room: vec3<f32>;
    var color: vec3<f32>;
    var param_4: vec3<f32>;

    let _e47 = (*uv_2);
    param = _e47;
    let _e48 = getFromColor((&param));
    a = _e48;
    let _e49 = (*uv_2);
    param_1 = _e49;
    let _e50 = getToColor((&param_1));
    b = _e50;
    let _e52 = uniforms.progress;
    let _e54 = uniforms.progress;
    let _e57 = uniforms.smoothness;
    t = mix(_e52, smoothstep(0f, 1f, _e54), _e57);
    let _e59 = a;
    param_2 = clamp(_e59.xyz, vec3(0f), vec3(1f));
    let _e64 = toLinear((&param_2));
    let _e66 = a[3u];
    la = (_e64 * _e66);
    let _e68 = b;
    param_3 = clamp(_e68.xyz, vec3(0f), vec3(1f));
    let _e73 = toLinear((&param_3));
    let _e75 = b[3u];
    lb = (_e73 * _e75);
    let _e77 = la;
    let _e78 = lb;
    let _e79 = t;
    base = mix(_e77, _e78, vec3(_e79));
    let _e83 = a[3u];
    let _e85 = b[3u];
    let _e86 = t;
    alpha = mix(_e83, _e85, _e86);
    let _e89 = uniforms.overlap;
    let _e90 = t;
    let _e91 = t;
    extra = (_e89 * min(_e90, (1f - _e91)));
    let _e95 = extra;
    let _e96 = la;
    let _e97 = lb;
    excess = ((_e96 + _e97) * _e95);
    let _e100 = alpha;
    let _e102 = base;
    room = max((vec3(_e100) - _e102), vec3<f32>(0.00001f, 0.00001f, 0.00001f));
    let _e105 = base;
    let _e106 = room;
    let _e107 = excess;
    let _e109 = room;
    color = (_e105 + (_e106 * (vec3(1f) - exp((-(_e107) / _e109)))));
    let _e116 = alpha;
    if (_e116 <= 0f) {
        return vec4<f32>(0f, 0f, 0f, 0f);
    }
    let _e118 = color;
    let _e119 = alpha;
    param_4 = clamp((_e118 / vec3(_e119)), vec3(0f), vec3(1f));
    let _e125 = toSrgb((&param_4));
    let _e126 = alpha;
    return vec4<f32>(_e125.x, _e125.y, _e125.z, _e126);
}

fn main_1() {
    var param_5: vec2<f32>;

    let _e31 = _uv_1;
    param_5 = _e31;
    let _e32 = transition((&param_5));
    _fragColor = _e32;
    return;
}

@fragment 
fn main(@location(0) _uv: vec2<f32>) -> @location(0) vec4<f32> {
    _uv_1 = _uv;
    main_1();
    let _e3 = _fragColor;
    return _e3;
}
