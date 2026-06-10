#ifdef GL_ES
precision mediump float;
#endif

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;

// 1. Random function
float random(in vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

// 2. Value noise
float noise(in vec2 st) {
    vec2 i = floor(st);
    vec2 f = fract(st);

    float a = random(i);
    float b = random(i + vec2(1.0, 0.0));
    float c = random(i + vec2(0.0, 1.0));
    float d = random(i + vec2(1.0, 1.0));

    // Smooth interpolation
    vec2 u = f * f * (3.0 - 2.0 * f);

    return mix(a, b, u.x) +
           (c - a) * u.y * (1.0 - u.x) +
           (d - b) * u.x * u.y;
}

// 3. Fractional Brownian Motion (5 octaves)
float fbm(in vec2 st) {
    float value = 0.0;
    float lacunarity = 2.5;
    float gain = 0.5;

    float amplitude = 0.5;
    float frequency = 1.1;

    for (int i = 0; i < 6; i++) {
        value += amplitude * noise(frequency *st);
        st *= 2.0;
        amplitude *= gain;
        frequency *= lacunarity;
    }
    return value;
}

void main() {
    // Normalize coordinates and correct aspect ratio
    vec2 uv = gl_FragCoord.xy / u_resolution.xy;
    uv.x *= u_resolution.x / u_resolution.y;

    // Zoom out to see more of the noise pattern
    uv *= 6.0;

    // Domain warping — distort space using layered fbm, animated over time
    vec2 q = vec2(0.0);
    q.x = fbm(uv + vec2(0.0,        u_time * 0.2));
    q.y = fbm(uv + vec2(u_time * 0.1, 0.0));

    vec2 r = vec2(0.0);
    r.x = fbm(uv + 1.0 * q + vec2(1.7, 9.2) + 0.150 * u_time);
    r.y = fbm(uv + 1.0 * q + vec2(8.3, 2.8) + 0.126 * u_time);

    float f = fbm(uv + r) * 1.;

    // Water colors
    vec3 deepWater       = vec3(0.0, 0.2, 0.5);
    vec3 shallowWater    = vec3(0.0, 0.6, 0.8);
    vec3 waterHighlights = vec3(0.8, 0.9, 1.0);

    vec3 color = mix(deepWater, shallowWater, f);
    color = mix(color, waterHighlights, smoothstep(0.65, 0.75, f));

    gl_FragColor = vec4(color, 1.0);
}
