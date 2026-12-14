// Portfolio content. Static HTML strings rendered into the dossier sheet.
// Facts come only from the uploaded report, course briefs, photos and video.

export const PROFILE = {
  name: 'Harrison McCleary',
  line: 'Electrical and computer engineering · NC State',
  about: `
<p class="k">Personnel file</p>
<h2>Harrison McCleary</h2>
<p class="lede">I study electrical and computer engineering at NC State. My work sits where transistors meet systems: analog and RF integrated circuits on one side, embedded hardware that leaves the bench and flies on the other.</p>
<h3>What I work on</h3>
<ul class="hl">
  <li><b>Analog IC design.</b> Amplifiers, bias networks and regulators designed transistor by transistor in Cadence, from hand calculation to verified simulation.</li>
  <li><b>RF IC design.</b> 6–7 GHz Wi-Fi 6E building blocks in 45 nm CMOS, with on-chip spiral inductors modelled in ASITIC.</li>
  <li><b>Embedded hardware.</b> Microcontroller boards, 2.4 GHz radio links and a quadcopter that has been flight-tested.</li>
</ul>
<h3>What's in the cabinet</h3>
<table>
  <thead><tr><th>Drawer</th><th>Project</th><th>Inside</th></tr></thead>
  <tbody>
    <tr><td>Top</td><td>LDO regulator, 90 nm CMOS</td><td>Summary and the full 25-page report</td></tr>
    <tr><td>Second</td><td>Quadcopter and radio controller</td><td>Photos and a flight test on the TV</td></tr>
    <tr><td>Third</td><td>6 GHz Wi-Fi 6E amplifier</td><td>Design brief and targets</td></tr>
    <tr><td>Bottom</td><td>7 GHz VCO or mixer</td><td>Design brief and targets</td></tr>
  </tbody>
</table>
<h3>Finding your way around</h3>
<p>Pull a drawer to bring a folder to the desk. Pages are read under the magnifying glass: move over the sheet to zoom in, or switch the glass off from the top bar. Video plays on the box TV beside the desk. Press Esc to step back, keys 1–4 open the drawers, and "All projects" in the top corner lists everything at once.</p>
`
};

export const PROJECTS = [
  {
    id: 'ldo',
    drawerLabel: 'LDO Regulator',
    drawerSub: '90 nm CMOS · ECE 511',
    folderTab: 'LDO · 90 nm',
    tip: { title: 'Low-dropout regulator', line: 'Folded-cascode OTA in 90 nm CMOS. All 12 specs met.' },
    tabs: [
      { id: 'summary', label: 'Summary', kind: 'html', html: `
<span class="stamp">All 12 specs met</span>
<p class="k">ECE 511 Analog Electronics · NC State · December 2026 · with Thomas Shingleton</p>
<h2>A 1.5 V low-dropout regulator in 90 nm CMOS</h2>
<p class="lede">A linear regulator that holds 1.500 V from a 1.2 V reference across a 2.5–4.2 V input and a 0.5–12 mA load. At its heart is a single-stage, wide-swing folded-cascode OTA with a PMOS input pair and a supply-independent bias, driving a large PMOS pass transistor through a resistive feedback network.</p>
<div class="figs">
  <div class="fig"><b>83.5°</b><span>regulator phase margin, spec &gt;80°</span></div>
  <div class="fig"><b>0.025 mV/V</b><span>line regulation, spec &lt;0.5</span></div>
  <div class="fig"><b>0.017 mV/mA</b><span>worst-case load regulation, spec &lt;0.03</span></div>
  <div class="fig"><b>2.21 mW</b><span>OTA power, budget 3 mW</span></div>
</div>
<div class="role">
  <p><b>My part.</b> I designed the bias circuit that supplies every OTA gate voltage: the startup circuit, the beta-multiplier core and the voltage generator. I helped develop the high-level OTA structure, tested the complete regulator, and wrote the final report. Thomas Shingleton sized the OTA devices and verified it against each spec. We split the work 50/50.</p>
</div>
<h3>Design decisions worth a look</h3>
<ul class="hl">
  <li><b>A startup that actually lets go.</b> A length sweep of the startup inverter showed that at L = 1 µm it never turns off and the bias voltages miss their targets. Anything from 5 µm works; I chose 30 µm, which hands off cleanly and cuts startup current to about 9 µA.</li>
  <li><b>Trading headroom between devices.</b> Sweeping the diode ratio K from 3.3 to 6 moved saturation margin from M3 to M1 (121 → 258 mV on one, 180 → 38 mV on the other). K ≈ 3.3 keeps both positive and every bias output on target, with body effect on M3 supplying the threshold shift.</li>
  <li><b>Stable into 1 µF with 0.5 Ω ESR.</b> A 6 pF feed-forward capacitor across the top feedback resistor adds a lead zero at 2.65 MHz, lifting phase margin to 83.5° at the 6.07 MHz crossover. A 2.5 → 3.5 V line step moves the output by just 1.2 mV.</li>
  <li><b>Supply-independent bias.</b> The beta-multiplier sets 16.1 µA from ΔV<sub>GS</sub> across a 5.5 kΩ resistor, its positive-feedback loop gain held at |T| ≈ 0.60, with cascoded mirrors to keep the current flat as the supply moves.</li>
  <li><b>Honest margins.</b> Bandwidth passes by about 1% and PSRR+ by 0.5 dB. The report spells out where the leftover 0.79 mW and longer cascodes would buy more room.</li>
</ul>
<h3>Specification versus simulation</h3>
<table class="stack">
  <thead><tr><th>Parameter</th><th>Spec</th><th>Achieved</th></tr></thead>
  <tbody>
    <tr><td>Line regulation</td><td>&lt; 0.5 mV/V</td><td>0.025 mV/V</td></tr>
    <tr><td>Load regulation</td><td>&lt; 0.03 mV/mA</td><td>0.017 mV/mA</td></tr>
    <tr><td>Regulator phase margin (1 mA)</td><td>&gt; 80°</td><td>83.5°</td></tr>
    <tr><td>Unity-gain bandwidth</td><td>&gt; 250 MHz</td><td>252.8 MHz</td></tr>
    <tr><td>Slew rate</td><td>&gt; 15 V/µs</td><td>133 rise / 177 fall V/µs</td></tr>
    <tr><td>CMRR</td><td>&gt; 70 dB</td><td>97.0 dB</td></tr>
    <tr><td>PSRR+</td><td>&gt; 70 dB</td><td>70.5 dB</td></tr>
    <tr><td>Input-referred noise</td><td>&lt; 15 nV/√Hz</td><td>4.33 nV/√Hz, 1/f corner 15 kHz</td></tr>
    <tr><td>Output swing</td><td>&gt; 1.5 V<sub>pp</sub></td><td>1.504 V<sub>pp</sub></td></tr>
    <tr><td>Input common-mode range</td><td>Maximise overlap</td><td>0.113–2.292 V</td></tr>
    <tr><td>Power dissipation</td><td>&lt; 3 mW</td><td>2.21 mW</td></tr>
    <tr><td>Open-loop gain</td><td>Set by team</td><td>70.5 dB</td></tr>
  </tbody>
</table>
<p class="note">Cadence simulation on the gpdk090 kit, 2 V devices, 2.5 V supply. The full report is in the next tab.</p>
` },
      { id: 'report', label: 'Full report (25 pages)', kind: 'pages' }
    ],
    pages: {
      count: 25,
      src: i => `assets/report/p-${String(i).padStart(2, '0')}.jpg`,
      jump: [
        { label: 'Compliance table', page: 4 },
        { label: 'Top-level schematic', page: 12 },
        { label: 'OTA schematic', page: 13 },
        { label: 'Bias circuit', page: 14 },
        { label: 'OTA frequency response', page: 16 },
        { label: 'Regulator PM and regulation', page: 20 }
      ]
    }
  },

  {
    id: 'drone',
    drawerLabel: 'Quadcopter',
    drawerSub: 'Flight board + RF remote',
    folderTab: 'Quadcopter',
    tip: { title: 'Quadcopter and radio controller', line: 'Teensy flight board, 2.4 GHz link, flight-tested.' },
    tabs: [
      { id: 'summary', label: 'Summary', kind: 'html', html: `
<span class="stamp">Flight tested</span>
<p class="k">Embedded hardware · aircraft and handheld transmitter</p>
<h2>A quadcopter and the controller that flies it</h2>
<p class="lede">Two boards that talk to each other over 2.4 GHz: a flight board strapped to a carbon-fibre quadcopter, and a handheld transmitter in a 3D-printed grip. The tape on the TV shows it hovering in a netted flight cage.</p>
<div class="figs">
  <div class="fig"><b>4</b><span>brushless motors</span></div>
  <div class="fig"><b>2.4 GHz</b><span>nRF24L01 link at both ends</span></div>
  <div class="fig"><b>2</b><span>gimbal sticks on the transmitter</span></div>
</div>
<div class="duo">
  <div>
    <h3>On the aircraft</h3>
    <ul class="hl">
      <li><b>Flight board.</b> A green PCB carrying a Teensy microcontroller, mounted at the centre of the frame.</li>
      <li><b>Sensing.</b> A sensor breakout board on top of the flight board.</li>
      <li><b>Radio.</b> An nRF24L01 2.4 GHz module receiving stick commands.</li>
      <li><b>Airframe.</b> Carbon-fibre frame with four brushless motors and carbon-fibre propellers.</li>
    </ul>
  </div>
  <div>
    <h3>In the hand</h3>
    <ul class="hl">
      <li><b>Controller board.</b> A second PCB with its own Teensy.</li>
      <li><b>Inputs.</b> Two gimbal joysticks for throttle, yaw, pitch and roll.</li>
      <li><b>Feedback.</b> An OLED display on the board.</li>
      <li><b>Radio and power.</b> An nRF24L01 module and a 9 V battery, all in a 3D-printed blue grip.</li>
    </ul>
  </div>
</div>
<p class="note">Photos are in the next tab. The flight test plays on the TV beside the desk.</p>
` },
      { id: 'photos', label: 'Photos', kind: 'photos' },
      { id: 'tv', label: 'Watch the flight test on the TV', kind: 'tv' }
    ],
    photos: [
      { src: 'assets/drone.jpg', caption: 'The assembled quadcopter: Teensy flight board, sensor breakout and nRF24L01 radio on a carbon-fibre frame.' },
      { src: 'assets/controller.jpg', caption: 'The handheld transmitter: two gimbal sticks, an OLED display, a Teensy and an nRF24L01 in a 3D-printed grip, powered by a 9 V battery.' }
    ],
    video: { src: 'assets/drone.mp4', poster: 'assets/drone_poster.jpg', channel: 'CH 3', title: 'Hover test in the flight cage' }
  },

  {
    id: 'wifi-amp',
    drawerLabel: 'Wi-Fi 6E Amp',
    drawerSub: '6 GHz LNA/PA · ECE 712',
    folderTab: '6 GHz amp',
    tip: { title: '6 GHz Wi-Fi 6E amplifier', line: 'LNA or PA in 45 nm CMOS for channel 207.' },
    tabs: [
      { id: 'summary', label: 'Design brief', kind: 'html', html: `
<span class="stamp soft">Write-up<br>coming soon</span>
<p class="k">ECE 712 Integrated Circuits for Wireless Communications · Project 1 · Spring 2026</p>
<h2>A 6 GHz amplifier for Wi-Fi 6E in 45 nm CMOS</h2>
<p class="lede">The brief: a low-noise amplifier or a power amplifier for 802.11ax channel 207, 6905–7065 MHz, with every inductor integrated on chip. Allowed one ideal supply and one reference current of at most 200 µA; everything else, including bias and bypassing, designed in.</p>
<div class="figs">
  <div class="fig"><b>160 MHz</b><span>2 dB bandwidth at 6.9–7.07 GHz</span></div>
  <div class="fig"><b>15 dB</b><span>operating power gain at centre</span></div>
  <div class="fig"><b>10 MHz–100 GHz</b><span>unconditional stability</span></div>
</div>
<h3>Target specifications</h3>
<table>
  <thead><tr><th>Metric</th><th>LNA target</th><th>PA target</th></tr></thead>
  <tbody>
    <tr><td>Noise figure</td><td>&lt; 1.7 dB</td><td>&lt; 6 dB</td></tr>
    <tr><td>Compression</td><td>iP1dB &gt; −15 dBm</td><td>oP1dB &gt; +10 dBm</td></tr>
    <tr><td>Power metric</td><td>P<sub>DC</sub> &lt; 10 mW</td><td>Peak PAE &gt; 25%</td></tr>
    <tr><td>Power gain</td><td>15 dB</td><td>15 dB</td></tr>
    <tr><td>|S11| across band</td><td>&lt; −10 dB</td><td>&lt; −10 dB</td></tr>
    <tr><td>|S22| across band</td><td>&lt; −10 dB</td><td>&lt; −3 dB</td></tr>
    <tr><td>IP3</td><td>10 dB above compression</td><td>10 dB above compression</td></tr>
  </tbody>
</table>
<h3>Toolchain</h3>
<p>Cadence for all circuit simulation on the 45 nm GPDK, ASITIC for designing and modelling every spiral inductor, with on-chip bypass capacitors at the cascode gate and supply.</p>
<p class="note">The design report for this project will be added here.</p>
` }
    ]
  },

  {
    id: 'vco-mixer',
    drawerLabel: 'VCO / Mixer',
    drawerSub: '7 GHz · 45 nm · ECE 712',
    folderTab: 'VCO / mixer',
    tip: { title: '7 GHz VCO or mixer', line: 'Wi-Fi 6E frequency synthesis or downconversion in 45 nm CMOS.' },
    tabs: [
      { id: 'summary', label: 'Design brief', kind: 'html', html: `
<span class="stamp soft">Write-up<br>coming soon</span>
<p class="k">ECE 712 Integrated Circuits for Wireless Communications · Project 2 · Spring 2026</p>
<h2>A 7 GHz VCO or mixer in 45 nm CMOS</h2>
<p class="lede">The second half of the same Wi-Fi 6E receiver chain: either a voltage-controlled oscillator covering 6.7–7.3 GHz or a mixer driven by an LO swept across 6905–7065 MHz. Two supplies (1.0 V and 2.5 V), one 100 µA bias current, ASITIC-modelled inductors and varactors from the kit.</p>
<div class="figs">
  <div class="fig"><b>−110 dBc/Hz</b><span>VCO phase noise at 1 MHz offset</span></div>
  <div class="fig"><b>&gt; 15 dB</b><span>mixer conversion gain</span></div>
  <div class="fig"><b>&lt; 20 mW</b><span>DC power, either design</span></div>
</div>
<h3>Target specifications</h3>
<table>
  <thead><tr><th>VCO target</th><th>Mixer target</th></tr></thead>
  <tbody>
    <tr><td>Tuning 6.7–7.3 GHz, monotonic</td><td>|S11| &lt; −10 dB</td></tr>
    <tr><td>Phase noise &lt; −110 dBc/Hz at 1 MHz</td><td>NF &lt; 7.5 dB</td></tr>
    <tr><td>P<sub>DC</sub> &lt; 20 mW</td><td>P<sub>DC</sub> &lt; 20 mW</td></tr>
    <tr><td>K<sub>VCO</sub> &lt; 500 MHz/V</td><td>Conversion gain &gt; 15 dB</td></tr>
    <tr><td>Swing &gt; 1.0 V<sub>ppd</sub></td><td>iP1dB &gt; −13 dBm</td></tr>
  </tbody>
</table>
<h3>Constraints that shape the design</h3>
<ul class="hl">
  <li><b>VCO.</b> Evaluated with half-size dummy loads on each side to stand in for a buffer, with phase noise and gain checked in every band. Multiple bands with at least 40% overlap encouraged; one kick-start current pulse allowed.</li>
  <li><b>Mixer.</b> Evaluated at RF = LO ± 1 MHz, with 25% duty-cycle LO signals of up to 1 V available.</li>
</ul>
<p class="note">The design report for this project will be added here.</p>
` }
    ]
  }
];
