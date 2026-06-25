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

#define OCTAVES 6
float fbm (in vec2 st) {
    // Initial values
    float value = 0.0;
    float amplitude = .5;
    float frequency = 0.;
    //
    // Loop of octaves
    for (int i = 0; i < OCTAVES; i++) {
        value += amplitude * noise(st);
        st *= 2.;
        amplitude *= .5;
    }
    return value;
}

void main() {
    // Normalize coordinates and correct aspect ratio
    vec2 uv = gl_FragCoord.xy / u_resolution.xy;
    uv = uv * 2.0 - 1.0;
    uv.x *= u_resolution.x / u_resolution.y;

    // Line parameters
    float amplitude = 1.;
    float frequency = 1.;
    float t = 0.01 * (-u_time * 130.0);

    // Calculate the wave line
    float wave = sin(uv.x * frequency);
    wave += sin(uv.x*frequency * 2.1 + t) * 4.5;
    wave += sin(uv.x*frequency*1.72 + t*1.121)*4.0;
    wave += sin(uv.x*frequency*2.221 + t*0.437)*5.0;
    wave += sin(uv.x*frequency*3.1122+ t*4.269)*2.5;
    wave *= amplitude * 0.06;
    
    // dist tells us how far a pixel is from the wave line
    float dist = uv.y - wave;
    
    // Create a smooth mask: 1.0 below the wave, 0.0 above it
    float waterMask = smoothstep(0.01, -0.01, dist);

    // --- PERLIN NOISE & DOMAIN WARPING ---
    // Keep a separate variable for noise coordinates so we can scroll them
    vec2 noise_uv = uv;
    noise_uv.y -= u_time * 0.2;
    
    vec2 q = vec2(0.);
    q.x = fbm( noise_uv + 0.00 * u_time);
    q.y = fbm( noise_uv + vec2(1.0));

    vec2 r = vec2(0.);
    r.x = fbm( noise_uv + 1.0*q + vec2(1.7,9.2)+ 0.15*u_time );
    r.y = fbm( noise_uv + 1.0*q + vec2(8.3,2.8)+ 0.126*u_time);

    float f = fbm(noise_uv + r);

    // --- NEW FOAM LOGIC ---
    
    // 1. Calculate positive depth below the wave (since dist is negative below the wave)
    float depth = -dist; 

    // 2. Perturb the depth using the noise. 
    // Subtracting 'f' makes the foam stretch further down into the water organically.
    float perturbed_depth = depth - (f * 0.07); 

    // 3. Create the foam mask. It fades out as perturbed_depth increases.
    float foam = smoothstep(0.15, 0.0, perturbed_depth);
    
    // 4. Add a tighter, brighter crest right at the very edge for contrast
    float crest = smoothstep(0.05, 0.0, perturbed_depth) * 0.8;
    foam = clamp(foam + crest, 0.0, 1.0);


    // --- COLORS & COMPOSITING ---
    vec3 deepWater    = vec3(0.0, 0.2, 0.5);
    vec3 shallowWater = vec3(0.0, 0.6, 0.8);
    vec3 waterHighlights = vec3(0.8, 0.9, 1.0);

    // The base water churns using the FBM
    vec3 ocean_color = mix(deepWater, shallowWater, f);

    // Mix the white foam over the ocean color
    vec3 final_color = mix(ocean_color, waterHighlights, foam);

    // Apply the overall water mask to hide everything above the wave line
    // Right now it leaves the top black. Change vec3(0.0) to a sand/beach color if desired!
    final_color = mix(vec3(0.0), final_color, waterMask);

    gl_FragColor = vec4((f*f*f+.6*f*f+.5)*final_color, 1.0);
}
