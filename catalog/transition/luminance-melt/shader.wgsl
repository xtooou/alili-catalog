// LuminanceMelt — WGSL, generated from https://github.com/gl-transitions/gl-transitions/blob/master/transitions/LuminanceMelt.glsl
// Author: 0gust1
// License: MIT
// Description: The outgoing image melts away in noisy vertical streaks, depending on its brightness
// Bindings and uniform layout: see the gl-transitions package README

struct Uniforms {
    progress: f32,
    ratio: f32,
    direction: i32,
    l_threshold: f32,
    above: i32,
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

fn getToColor(uv: ptr<function, vec2<f32>>) -> vec4<f32> {
    let _e44 = (*uv)[0u];
    let _e46 = (*uv)[1u];
    let _e49 = textureSampleLevel(_to, _sampler, vec2<f32>(_e44, (1f - _e46)), 0f);
    return _e49;
}

fn luminance(color: ptr<function, vec4<f32>>) -> f32 {
    let _e44 = (*color)[0u];
    let _e47 = (*color)[1u];
    let _e51 = (*color)[2u];
    return (((_e44 * 0.299f) + (_e47 * 0.587f)) + (_e51 * 0.114f));
}

fn getFromColor(uv_1: ptr<function, vec2<f32>>) -> vec4<f32> {
    let _e44 = (*uv_1)[0u];
    let _e46 = (*uv_1)[1u];
    let _e49 = textureSampleLevel(_from, _sampler, vec2<f32>(_e44, (1f - _e46)), 0f);
    return _e49;
}

fn rand(co: ptr<function, vec2<f32>>) -> f32 {
    let _e43 = (*co);
    return fract((sin(dot(_e43, vec2<f32>(12.9898f, 78.233f))) * 43758.547f));
}

fn mod289_u0028_vf3_u003b(x: ptr<function, vec3<f32>>) -> vec3<f32> {
    let _e43 = (*x);
    let _e44 = (*x);
    return (_e43 - (floor((_e44 * 0.0034602077f)) * 289f));
}

fn permute(x_1: ptr<function, vec3<f32>>) -> vec3<f32> {
    var param: vec3<f32>;

    let _e44 = (*x_1);
    let _e48 = (*x_1);
    param = (((_e44 * 34f) + vec3(1f)) * _e48);
    let _e50 = mod289_u0028_vf3_u003b((&param));
    return _e50;
}

fn mod289_u0028_vf2_u003b(x_2: ptr<function, vec2<f32>>) -> vec2<f32> {
    let _e43 = (*x_2);
    let _e44 = (*x_2);
    return (_e43 - (floor((_e44 * 0.0034602077f)) * 289f));
}

fn snoise(v: ptr<function, vec2<f32>>) -> f32 {
    var i: vec2<f32>;
    var x0_: vec2<f32>;
    var i1_: vec2<f32>;
    var x12_: vec4<f32>;
    var param_1: vec2<f32>;
    var p: vec3<f32>;
    var param_2: vec3<f32>;
    var param_3: vec3<f32>;
    var m: vec3<f32>;
    var x_3: vec3<f32>;
    var h: vec3<f32>;
    var ox: vec3<f32>;
    var a0_: vec3<f32>;
    var g: vec3<f32>;

    let _e57 = (*v);
    let _e58 = (*v);
    i = floor((_e57 + vec2(dot(_e58, vec2<f32>(0.36602542f, 0.36602542f)))));
    let _e63 = (*v);
    let _e64 = i;
    let _e66 = i;
    x0_ = ((_e63 - _e64) + vec2(dot(_e66, vec2<f32>(0.21132487f, 0.21132487f))));
    let _e71 = x0_[0u];
    let _e73 = x0_[1u];
    i1_ = select(vec2<f32>(0f, 1f), vec2<f32>(1f, 0f), vec2((_e71 > _e73)));
    let _e77 = x0_;
    x12_ = (_e77.xyxy + vec4<f32>(0.21132487f, 0.21132487f, -0.57735026f, -0.57735026f));
    let _e80 = i1_;
    let _e81 = x12_;
    let _e83 = (_e81.xy - _e80);
    x12_[0u] = _e83.x;
    x12_[1u] = _e83.y;
    let _e88 = i;
    param_1 = _e88;
    let _e89 = mod289_u0028_vf2_u003b((&param_1));
    i = _e89;
    let _e91 = i[1u];
    let _e93 = i1_[1u];
    param_2 = (vec3(_e91) + vec3<f32>(0f, _e93, 1f));
    let _e97 = permute((&param_2));
    let _e99 = i[0u];
    let _e103 = i1_[0u];
    param_3 = ((_e97 + vec3(_e99)) + vec3<f32>(0f, _e103, 1f));
    let _e106 = permute((&param_3));
    p = _e106;
    let _e107 = x0_;
    let _e108 = x0_;
    let _e110 = x12_;
    let _e112 = x12_;
    let _e115 = x12_;
    let _e117 = x12_;
    m = max((vec3(0.5f) - vec3<f32>(dot(_e107, _e108), dot(_e110.xy, _e112.xy), dot(_e115.zw, _e117.zw))), vec3(0f));
    let _e125 = m;
    let _e126 = m;
    m = (_e125 * _e126);
    let _e128 = m;
    let _e129 = m;
    m = (_e128 * _e129);
    let _e131 = p;
    x_3 = ((fract((_e131 * vec3<f32>(0.024390243f, 0.024390243f, 0.024390243f))) * 2f) - vec3(1f));
    let _e137 = x_3;
    h = (abs(_e137) - vec3(0.5f));
    let _e141 = x_3;
    ox = floor((_e141 + vec3(0.5f)));
    let _e145 = x_3;
    let _e146 = ox;
    a0_ = (_e145 - _e146);
    let _e148 = a0_;
    let _e149 = a0_;
    let _e151 = h;
    let _e152 = h;
    let _e158 = m;
    m = (_e158 * (vec3(1.7928429f) - (((_e148 * _e149) + (_e151 * _e152)) * 0.85373473f)));
    let _e161 = a0_[0u];
    let _e163 = x0_[0u];
    let _e166 = h[0u];
    let _e168 = x0_[1u];
    g[0u] = ((_e161 * _e163) + (_e166 * _e168));
    let _e172 = a0_;
    let _e174 = x12_;
    let _e177 = h;
    let _e179 = x12_;
    let _e182 = ((_e172.yz * _e174.xz) + (_e177.yz * _e179.yw));
    g[1u] = _e182.x;
    g[2u] = _e182.y;
    let _e187 = m;
    let _e188 = g;
    return (130f * dot(_e187, _e188));
}

fn transition(uv_2: ptr<function, vec2<f32>>) -> vec4<f32> {
    var center: vec2<f32>;
    var p_1: vec2<f32>;
    var x_4: f32;
    var dist: f32;
    var param_4: vec2<f32>;
    var r: f32;
    var param_5: vec2<f32>;
    var m_1: f32;
    var param_6: vec2<f32>;
    var param_7: vec4<f32>;
    var local: f32;
    var param_8: vec2<f32>;
    var param_9: vec4<f32>;
    var local_1: f32;
    var param_10: vec2<f32>;
    var param_11: vec2<f32>;
    var phi_372_: bool;
    var phi_400_: bool;

    let _e60 = uniforms.direction;
    center = vec2<f32>(1f, select(0f, 1f, (_e60 != 0i)));
    let _e64 = (*uv_2);
    p_1 = (_e64 / vec2<f32>(1f, 1f));
    let _e67 = uniforms.progress;
    x_4 = _e67;
    let _e68 = center;
    let _e69 = p_1;
    let _e72 = uniforms.progress;
    let _e74 = p_1[0u];
    param_4 = vec2<f32>(_e74, 0f);
    let _e76 = snoise((&param_4));
    dist = (distance(_e68, _e69) - (_e72 * exp(_e76)));
    let _e80 = x_4;
    let _e82 = p_1[0u];
    param_5 = vec2<f32>(_e82, 0.1f);
    let _e84 = rand((&param_5));
    r = (_e80 - _e84);
    let _e87 = uniforms.above;
    if (_e87 != 0i) {
        let _e89 = dist;
        let _e90 = r;
        let _e91 = (_e89 <= _e90);
        phi_372_ = _e91;
        if _e91 {
            let _e92 = p_1;
            param_6 = _e92;
            let _e93 = getFromColor((&param_6));
            param_7 = _e93;
            let _e94 = luminance((&param_7));
            let _e96 = uniforms.l_threshold;
            phi_372_ = (_e94 > _e96);
        }
        let _e99 = phi_372_;
        if _e99 {
            local = 1f;
        } else {
            let _e101 = uniforms.progress;
            let _e103 = uniforms.progress;
            let _e106 = uniforms.progress;
            local = ((_e101 * _e103) * _e106);
        }
        let _e108 = local;
        m_1 = _e108;
    } else {
        let _e109 = dist;
        let _e110 = r;
        let _e111 = (_e109 <= _e110);
        phi_400_ = _e111;
        if _e111 {
            let _e112 = p_1;
            param_8 = _e112;
            let _e113 = getFromColor((&param_8));
            param_9 = _e113;
            let _e114 = luminance((&param_9));
            let _e116 = uniforms.l_threshold;
            phi_400_ = (_e114 < _e116);
        }
        let _e119 = phi_400_;
        if _e119 {
            local_1 = 1f;
        } else {
            let _e121 = uniforms.progress;
            let _e123 = uniforms.progress;
            let _e126 = uniforms.progress;
            local_1 = ((_e121 * _e123) * _e126);
        }
        let _e128 = local_1;
        m_1 = _e128;
    }
    let _e129 = p_1;
    param_10 = _e129;
    let _e130 = getFromColor((&param_10));
    let _e131 = p_1;
    param_11 = _e131;
    let _e132 = getToColor((&param_11));
    let _e133 = m_1;
    return mix(_e130, _e132, vec4(_e133));
}

fn main_1() {
    var param_12: vec2<f32>;

    let _e43 = _uv_1;
    param_12 = _e43;
    let _e44 = transition((&param_12));
    _fragColor = _e44;
    return;
}

@fragment 
fn main(@location(0) _uv: vec2<f32>) -> @location(0) vec4<f32> {
    _uv_1 = _uv;
    main_1();
    let _e3 = _fragColor;
    return _e3;
}
