import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import ParticleSystem from '@/components/ParticleSystem'
import TestimonialsCarousel from '@/components/TestimonialsCarousel'
import HeroVideoBackground from '@/components/HeroVideoBackground'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Radio, ShieldCheck, Cpu, Sliders, Bot, Activity } from 'lucide-react'

export const metadata = {
  title: "22-Automations | Robot Arm AI Training, Predictive Maintenance & IndusEye RS3",
  description: "Precise Identification, Autonomous Flow. Engineered for Auto Spas, Fleet Bays & High-Duty Access. AI training for 6-axis robot arms (welding, painting), predictive maintenance for industries, and IndusEye RS3 24 GHz radar hardware."
}

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground font-sans relative selection:bg-primary selection:text-black">
      {/* Top Industrial Telemetry Bar */}
      <div className="w-full bg-secondary/80 border-b border-border/60 py-1.5 px-6 text-[11px] font-mono text-muted-foreground flex items-center justify-between overflow-x-auto whitespace-nowrap">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-primary">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            22-OS TELEMETRY: ACTIVE
          </span>
          <span className="hidden sm:inline text-border">|</span>
          <span className="hidden sm:inline text-emerald-400">
            FMCW RADAR: 24.125 GHz CALIBRATED
          </span>
          <span className="hidden md:inline text-border">|</span>
          <span className="hidden md:inline text-accent">
            ROBOT ARM AI TRAINING: WELDING · PAINTING
          </span>
        </div>
        <div className="flex items-center gap-4 pl-4 shrink-0">
          <span className="hidden lg:inline text-accent font-semibold">PILOT UNITS AVAILABLE</span>
          <Link href="/products/sensing-unit" className="text-white hover:text-primary transition-colors underline underline-offset-2">
            Inspect IndusEye RS3 →
          </Link>
        </div>
      </div>

      {/* Particle System */}
      <ParticleSystem />

      {/* Navigation */}
      <Navbar />

      {/* Hero Section */}
      <section className="pt-24 pb-20 px-6 relative overflow-hidden min-h-[90vh] flex items-center">
        {/* Background Video */}
        <HeroVideoBackground
          videoSources={[]}
          className="-z-20 opacity-30"
        />

        <div className="container mx-auto text-center relative z-10">
          <div className="relative">
            {/* Background Pattern */}
            <div className="absolute inset-0 -z-10 opacity-20">
              <div className="absolute inset-0 bg-gradient-radial from-primary/30 via-transparent to-transparent"></div>
              <div className="absolute top-0 left-0 w-full h-full bg-grid-pattern opacity-30"></div>
            </div>

            {/* Main Hero Content */}
            <div className="space-y-6 max-w-4xl mx-auto">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/25 text-primary text-xs font-mono font-semibold tracking-wider uppercase backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                Precise Identification, Autonomous Flow
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold hero-text-shadow tracking-tight leading-[1.1]">
                <span className="block text-gradient drop-shadow-lg">Industrial Radar Sensing.</span>
                <span className="block text-white drop-shadow-lg">AI-Trained Robot Arms.</span>
              </h1>

              <div className="space-y-2">
                <p className="text-lg md:text-xl font-semibold text-white/90">
                  Engineered for Factories, Robot Cells, Auto Spas, Fleet Bays, and High-Duty Entrances.
                </p>
                <p className="text-sm md:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed backdrop-blur-sm bg-background/30 rounded-xl p-4 border border-white/10 font-sans">
                  From training 6-axis robot arms to weld and paint, to predicting machine failures before they happen, to 24 GHz radar sensing that ignores soap foam and steam, 22-Automations brings intelligence to the factory floor.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-2">
                <Link href="/products/sensing-unit" className="w-full sm:w-auto">
                  <Button size="lg" className="w-full sm:w-auto text-sm font-mono uppercase tracking-wider px-6 min-h-11 py-2.5 glow-effect animate-pulse-glow backdrop-blur-md gap-2 font-bold bg-primary text-black hover:brightness-110 shadow-[0_0_25px_rgba(0,255,255,0.4)]">
                    Request a 30-Day Pilot Unit <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <a href="#ai-training" className="w-full sm:w-auto">
                  <Button size="lg" variant="outline" className="w-full sm:w-auto text-sm font-mono uppercase tracking-wider px-6 min-h-11 py-2.5 glass-effect backdrop-blur-md border-border/80 hover:border-accent text-white font-medium gap-2">
                    <Bot className="w-4 h-4 text-accent" /> Explore Robot AI Training
                  </Button>
                </a>
              </div>

              {/* Quick Spec Bar Ticker */}
              <div className="pt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto text-left">
                <div className="p-3 rounded-lg tech-border bg-card/60">
                  <div className="font-mono text-xs text-primary uppercase font-bold">24 GHz FMCW</div>
                  <div className="text-[11px] text-muted-foreground">Steam &amp; mist immune</div>
                </div>
                <div className="p-3 rounded-lg tech-border bg-card/60">
                  <div className="font-mono text-xs text-accent uppercase font-bold">1000 lb Rating</div>
                  <div className="text-[11px] text-muted-foreground">Magnetic lock coupling</div>
                </div>
                <div className="p-3 rounded-lg tech-border bg-card/60">
                  <div className="font-mono text-xs text-primary uppercase font-bold">HD Cat-Eye</div>
                  <div className="text-[11px] text-muted-foreground">Optical flow tracking</div>
                </div>
                <div className="p-3 rounded-lg tech-border bg-card/60">
                  <div className="font-mono text-xs text-emerald-400 uppercase font-bold">GTA Built</div>
                  <div className="text-[11px] text-muted-foreground">Recycled polymer shell</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Flagship Hardware Showcase Section */}
      <section className="py-20 px-6 bg-secondary/30 border-y border-border/50">
        <div className="container mx-auto max-w-6xl">
          <div className="tech-border rounded-2xl p-8 sm:p-12 bg-card/70 glow-effect">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-mono uppercase tracking-wider">
                  <Radio className="w-3.5 h-3.5" /> Flagship Hardware Innovation
                </div>
                <div className="space-y-2">
                  <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight">
                    IndusEye RS3
                  </h2>
                  <p className="text-base text-accent font-semibold font-mono">
                    Precise Identification, Autonomous Flow. Engineered for Auto Spa's &amp; High-Duty Access.
                  </p>
                </div>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Traditional photo-eyes false trigger in soapy water spray, high-pressure mist, and extreme sunlight glare.
                  IndusEye RS3 integrates millimeter-wave radar detection with a cat-eye optical sensor and ambient light relay to trigger car-wash cycles and high-speed rolling doors with 100% reliability.
                </p>

                {/* Enterprise Deployment Configurations */}
                <div className="p-4 rounded-xl tech-border bg-secondary/50 space-y-2">
                  <div className="text-xs font-mono text-muted-foreground uppercase">Target High-Duty Deployments:</div>
                  <div className="grid sm:grid-cols-3 gap-2 text-xs">
                    <div className="flex items-start gap-2 text-white">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-1.5" />
                      <span><strong>Auto Spa &amp; Car Wash Tunnels:</strong> Foam, steam &amp; spray proof</span>
                    </div>
                    <div className="flex items-start gap-2 text-white">
                      <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0 mt-1.5" />
                      <span><strong>Transit &amp; Fleet Bays:</strong> High-cycle ingress &amp; egress</span>
                    </div>
                    <div className="flex items-start gap-2 text-white">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 mt-1.5" />
                      <span><strong>Industrial Docks:</strong> Sunlight &amp; vibration immune</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-2">
                  <Link href="/products/sensing-unit" className="w-full sm:w-auto">
                    <Button className="w-full sm:w-auto font-mono text-xs uppercase tracking-wider gap-2 px-5 min-h-10 py-2 bg-primary text-black font-bold hover:brightness-110">
                      Request 30-Day Pilot Unit <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Link href="/contact" className="w-full sm:w-auto">
                    <Button variant="outline" className="w-full sm:w-auto font-mono text-xs uppercase tracking-wider border-border/80 hover:border-primary/50 text-white px-5 min-h-10 py-2">
                      Schedule Tech Consultation
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 flex items-center justify-center">
                <div className="relative w-full aspect-square max-w-[360px] flex items-center justify-center p-6 tech-border rounded-2xl bg-black/40">
                  <Image
                    src="/assets/products/product-enclosed.png"
                    alt="IndusEye RS3 compact sensing and access module"
                    width={360}
                    height={360}
                    className="object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.9)]"
                  />
                  <div className="absolute bottom-3 left-3 px-3 py-1 rounded bg-black/80 backdrop-blur-md text-[10px] font-mono text-primary border border-primary/30">
                    INDUSEYE RS3 · FMCW SENSOR
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Robotic AI Training: 6-Axis Robot Arms */}
      <section id="ai-training" className="py-20 px-6 bg-secondary/20 border-b border-border/40">
        <div className="container mx-auto max-w-6xl space-y-12">
          <div className="text-center space-y-4 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent/10 border border-accent/25 text-accent text-xs font-mono font-semibold tracking-wider uppercase">
              <Bot className="w-4 h-4 text-accent" />
              Robotic AI Training
            </div>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-white">
              AI Training for <span className="text-gradient">6-Axis Robot Arms</span>
            </h2>
            <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
              We train the AI that drives your 6-axis industrial robot arms for the job at hand. Whether the cell welds, paints, palletizes, or tends a machine, we teach the robot the task, tune its vision and path models, and commission it on your floor.
            </p>
          </div>

          {/* Job-Specific Training Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="tech-border bg-card/60 hover:bg-card/90 hover:border-accent/50 transition-all duration-300">
              <CardHeader className="p-6">
                <div className="text-xs font-mono text-accent font-bold uppercase tracking-wider mb-2">
                  Job 01
                </div>
                <CardTitle className="text-lg text-white">Robotic Welding</CardTitle>
                <CardDescription className="text-xs text-muted-foreground leading-relaxed pt-1">
                  Vision-guided seam finding and adaptive weld paths that hold bead quality when part fit-up varies.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 pt-0">
                <ul className="space-y-1.5 text-xs text-muted-foreground font-mono">
                  <li>• MIG / TIG / Spot Welding</li>
                  <li>• Seam Tracking &amp; Joint Detection</li>
                  <li>• Adaptive Torch Path Correction</li>
                  <li>• Weld Defect Inspection</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="tech-border bg-card/60 hover:bg-card/90 hover:border-accent/50 transition-all duration-300">
              <CardHeader className="p-6">
                <div className="text-xs font-mono text-accent font-bold uppercase tracking-wider mb-2">
                  Job 02
                </div>
                <CardTitle className="text-lg text-white">Spray Painting &amp; Coating</CardTitle>
                <CardDescription className="text-xs text-muted-foreground leading-relaxed pt-1">
                  Spray trajectories generated from the part geometry for even film build, less overspray, and less wasted paint.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 pt-0">
                <ul className="space-y-1.5 text-xs text-muted-foreground font-mono">
                  <li>• Automatic Spray Path Planning</li>
                  <li>• Uniform Film Thickness</li>
                  <li>• Overspray &amp; Material Reduction</li>
                  <li>• Coating Defect Detection</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="tech-border bg-card/60 hover:bg-card/90 hover:border-accent/50 transition-all duration-300">
              <CardHeader className="p-6">
                <div className="text-xs font-mono text-accent font-bold uppercase tracking-wider mb-2">
                  Job 03
                </div>
                <CardTitle className="text-lg text-white">Pick, Place &amp; Palletizing</CardTitle>
                <CardDescription className="text-xs text-muted-foreground leading-relaxed pt-1">
                  3D vision grasp models that pick mixed and randomly placed parts and stack loads to pattern.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 pt-0">
                <ul className="space-y-1.5 text-xs text-muted-foreground font-mono">
                  <li>• Bin Picking &amp; Grasp Models</li>
                  <li>• Mixed-SKU Palletizing</li>
                  <li>• Conveyor Tracking</li>
                  <li>• Collision-Free Motion</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="tech-border bg-card/60 hover:bg-card/90 hover:border-accent/50 transition-all duration-300">
              <CardHeader className="p-6">
                <div className="text-xs font-mono text-accent font-bold uppercase tracking-wider mb-2">
                  Job 04
                </div>
                <CardTitle className="text-lg text-white">Machine Tending &amp; Finishing</CardTitle>
                <CardDescription className="text-xs text-muted-foreground leading-relaxed pt-1">
                  CNC load and unload, deburring, grinding, and polishing with force-controlled contact.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 pt-0">
                <ul className="space-y-1.5 text-xs text-muted-foreground font-mono">
                  <li>• CNC Load / Unload Cells</li>
                  <li>• Deburring &amp; Grinding</li>
                  <li>• Force-Controlled Polishing</li>
                  <li>• Assembly &amp; Screwdriving</li>
                </ul>
              </CardContent>
            </Card>
          </div>

          {/* Delivery & Booking Callout */}
          <div className="tech-border rounded-xl p-8 bg-card/80 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-left">
              <div className="text-xs font-mono uppercase tracking-wider text-accent font-bold">
                How We Deliver
              </div>
              <h3 className="text-2xl font-bold text-white">
                Cell Assessment → Simulation &amp; Training → On-Site Commissioning
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
                We work with all major 6-axis industrial arm platforms, new cells or existing ones. Each project includes digital-twin simulation, AI model training on your parts, PLC integration, and operator handover.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <Link href="/contact" className="w-full sm:w-auto">
                <Button className="w-full sm:w-auto font-mono text-xs uppercase tracking-wider gap-2 px-5 min-h-10 py-2 bg-accent text-white font-bold hover:brightness-110 shadow-[0_0_20px_rgba(255,100,255,0.3)]">
                  Train My Robot Cell <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Predictive Maintenance For Industries */}
      <section id="predictive-maintenance" className="py-20 px-6 border-b border-border/40">
        <div className="container mx-auto max-w-6xl space-y-12">
          <div className="text-center space-y-4 max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-mono font-semibold tracking-wider uppercase">
              <Activity className="w-4 h-4" />
              Industrial Reliability
            </div>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-white">
              <span className="text-gradient">Predictive Maintenance</span> For Industries
            </h2>
            <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
              We turn machine data into early warnings. AI models watch vibration, temperature, current, and PLC signals and flag a failing motor, bearing, gearbox, or robot joint weeks before it stops your line.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <Card className="tech-border bg-card/60 hover:bg-card/90 hover:border-emerald-500/50 transition-all duration-300">
              <CardHeader className="p-6">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center mb-3 text-emerald-400">
                  <Radio className="w-5 h-5" />
                </div>
                <CardTitle className="text-lg text-white">Sensor &amp; PLC Data Capture</CardTitle>
                <CardDescription className="text-xs text-muted-foreground leading-relaxed pt-1">
                  We retrofit sensors and connect to your existing controllers without stopping production.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 pt-0">
                <ul className="space-y-1.5 text-xs text-muted-foreground font-mono">
                  <li>• Vibration &amp; Thermal Sensors</li>
                  <li>• Motor Current Monitoring</li>
                  <li>• Modbus / OPC UA / CAN</li>
                  <li>• Edge Gateways</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="tech-border bg-card/60 hover:bg-card/90 hover:border-emerald-500/50 transition-all duration-300">
              <CardHeader className="p-6">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center mb-3 text-emerald-400">
                  <Cpu className="w-5 h-5" />
                </div>
                <CardTitle className="text-lg text-white">AI Failure Prediction</CardTitle>
                <CardDescription className="text-xs text-muted-foreground leading-relaxed pt-1">
                  Anomaly detection and remaining-useful-life models trained on your own equipment history.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 pt-0">
                <ul className="space-y-1.5 text-xs text-muted-foreground font-mono">
                  <li>• Time-Series Anomaly Detection</li>
                  <li>• Remaining Useful Life (RUL)</li>
                  <li>• Bearing &amp; Gearbox Wear</li>
                  <li>• Robot Joint Health</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="tech-border bg-card/60 hover:bg-card/90 hover:border-emerald-500/50 transition-all duration-300">
              <CardHeader className="p-6">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center mb-3 text-emerald-400">
                  <Sliders className="w-5 h-5" />
                </div>
                <CardTitle className="text-lg text-white">Alerts &amp; Maintenance Planning</CardTitle>
                <CardDescription className="text-xs text-muted-foreground leading-relaxed pt-1">
                  Live dashboards and alerts so your team plans repairs instead of reacting to breakdowns.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 pt-0">
                <ul className="space-y-1.5 text-xs text-muted-foreground font-mono">
                  <li>• Real-Time Health Dashboards</li>
                  <li>• SMS / Email Alerts</li>
                  <li>• Spare-Parts Planning</li>
                  <li>• Downtime Reduction ROI</li>
                </ul>
              </CardContent>
            </Card>
          </div>

          <div className="flex justify-center">
            <Link href="/contact" className="w-full sm:w-auto">
              <Button variant="outline" className="w-full sm:w-auto font-mono text-xs uppercase tracking-wider gap-2 px-5 min-h-10 py-2 border-emerald-500/50 hover:border-emerald-400 text-white">
                Book a Plant Assessment <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Services Overview */}
      <section id="services" className="py-20 px-6">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16 space-y-3">
            <div className="text-xs font-mono uppercase tracking-wider text-primary">Our Services</div>
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-white">
              <span className="text-gradient">Three Ways</span> We Automate Your Facility
            </h2>
            <p className="text-base text-muted-foreground max-w-2xl mx-auto">
              Robots that learn the job, machines that warn you before they fail, and access sensing that keeps working in steam, foam, and glare.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <Card className="tech-border bg-card/40 hover:bg-card/70 hover:border-accent/50 transition-all duration-300">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-accent/20 flex items-center justify-center mb-4 text-accent">
                  <Bot className="w-6 h-6" />
                </div>
                <CardTitle className="text-xl text-white">AI Training for 6-Axis Robot Arms</CardTitle>
                <CardDescription className="text-xs text-muted-foreground leading-relaxed">
                  Job-specific AI training and commissioning for industrial robot cells.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1.5 text-xs text-muted-foreground font-mono">
                  <li>• Welding</li>
                  <li>• Painting &amp; Coating</li>
                  <li>• Pick, Place &amp; Palletizing</li>
                  <li>• Machine Tending &amp; Finishing</li>
                </ul>
                <a href="#ai-training" className="inline-flex items-center gap-1 text-xs font-mono text-accent mt-4 hover:underline">
                  Learn more <ArrowRight className="w-3 h-3" />
                </a>
              </CardContent>
            </Card>

            <Card className="tech-border bg-card/40 hover:bg-card/70 hover:border-emerald-500/50 transition-all duration-300">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-emerald-500/20 flex items-center justify-center mb-4 text-emerald-400">
                  <Activity className="w-6 h-6" />
                </div>
                <CardTitle className="text-xl text-white">Predictive Maintenance For Industries</CardTitle>
                <CardDescription className="text-xs text-muted-foreground leading-relaxed">
                  AI that predicts equipment failure before it causes unplanned downtime.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1.5 text-xs text-muted-foreground font-mono">
                  <li>• Vibration &amp; Thermal Monitoring</li>
                  <li>• Failure Prediction Models</li>
                  <li>• PLC / SCADA Integration</li>
                  <li>• Maintenance Dashboards</li>
                </ul>
                <a href="#predictive-maintenance" className="inline-flex items-center gap-1 text-xs font-mono text-emerald-400 mt-4 hover:underline">
                  Learn more <ArrowRight className="w-3 h-3" />
                </a>
              </CardContent>
            </Card>

            <Card className="tech-border bg-card/40 hover:bg-card/70 hover:border-primary/50 transition-all duration-300 relative overflow-hidden">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center mb-4 text-primary">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <CardTitle className="text-xl text-white flex items-center justify-between gap-2">
                  IndusEye RS3
                  <Badge variant="secondary" className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-mono">
                    ACTIVE
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground leading-relaxed">
                  24 GHz radar security and access sensing hardware engineered in Ontario.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-1.5 text-xs text-muted-foreground font-mono">
                  <li>• 24 GHz FMCW Radar</li>
                  <li>• HD Cat-Eye Optical Tracking</li>
                  <li>• 1000 lb Magnetic Lock</li>
                  <li>• Auto Spa &amp; Fleet Bays</li>
                </ul>
                <Link href="/products/sensing-unit" className="inline-flex items-center gap-1 text-xs font-mono text-primary mt-4 hover:underline">
                  Learn more <ArrowRight className="w-3 h-3" />
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 px-6">
        <div className="container mx-auto max-w-6xl">
          <TestimonialsCarousel />
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 px-6 border-t border-border/20">
        <div className="container mx-auto max-w-4xl space-y-8">
          <div className="text-center space-y-2">
            <div className="text-xs font-mono uppercase tracking-wider text-primary">Technical FAQ</div>
            <h2 className="text-3xl font-bold text-white">
              Frequently Asked Questions
            </h2>
            <p className="text-xs font-mono text-muted-foreground">
              Answers about robot arm AI training, predictive maintenance, and IndusEye RS3.
            </p>
          </div>
          <div className="space-y-4">
            <Card className="tech-border bg-card/40">
              <CardHeader className="p-6">
                <CardTitle className="text-lg text-primary">
                  How does IndusEye RS3 outperform optical photo-eyes in car washes and auto spas?
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 pt-0 text-sm text-muted-foreground leading-relaxed">
                Traditional optical sensors fail when coated with chemical soap froth, high-pressure water mist, or blinded by direct sunlight glare. IndusEye RS3 uses 24 GHz millimeter-wave FMCW radar calibrated at 24.125 GHz, penetrating airborne steam and foam curtains with 100% trigger accuracy.
              </CardContent>
            </Card>

            <Card className="tech-border bg-card/40">
              <CardHeader className="p-6">
                <CardTitle className="text-lg text-primary">
                  Which robot arms and jobs can you train?
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 pt-0 text-sm text-muted-foreground leading-relaxed">
                We train 6-axis industrial robot arms from all major platforms, in new or existing cells. Typical jobs are MIG/TIG/spot welding, spray painting and coating, pick-and-place and palletizing, machine tending, and deburring or polishing. Every project starts with a cell assessment and simulation before on-site commissioning.
              </CardContent>
            </Card>

            <Card className="tech-border bg-card/40">
              <CardHeader className="p-6">
                <CardTitle className="text-lg text-primary">
                  How does Predictive Maintenance work on my existing machines?
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 pt-0 text-sm text-muted-foreground leading-relaxed">
                We add vibration, temperature, and current sensors where needed and connect to your PLCs over Modbus, OPC UA, or CAN, without stopping production. AI models learn each machine's normal behaviour and alert your team when a motor, bearing, gearbox, or robot joint starts drifting toward failure.
              </CardContent>
            </Card>

            <Card className="tech-border bg-card/40">
              <CardHeader className="p-6">
                <CardTitle className="text-lg text-primary">
                  How does the 30-day on-site IndusEye RS3 pilot program work?
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 pt-0 text-sm text-muted-foreground leading-relaxed">
                We dispatch pre-calibrated evaluation units with plug-and-play wiring harnesses directly to your facility for live bay testing, backed by direct engineering support from our Greater Toronto Area hardware team.
              </CardContent>
            </Card>

            <Card className="tech-border bg-card/40">
              <CardHeader className="p-6">
                <CardTitle className="text-lg text-primary">
                  What is the typical commercial payback period for multi-bay retrofits?
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 pt-0 text-sm text-muted-foreground leading-relaxed">
                Commercial operators typically achieve full return on investment within 60 to 90 days by eliminating false door cycles, preventing vehicle collision damage, and cutting building thermal heating losses during Canadian winter cycles.
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="py-20 px-6">
        <div className="container mx-auto max-w-4xl text-center">
          <Card className="tech-border bg-card/60 glow-effect p-8 sm:p-12 space-y-6">
            <h3 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
              Ready to <span className="text-gradient">Scale Operations</span> Towards Seven Figures?
            </h3>
            <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto leading-relaxed">
              Schedule an enterprise consultation with our Ontario engineering team or request an IndusEye RS3 pilot unit for your facility.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-2">
              <Link href="/products/sensing-unit" className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto font-mono text-xs uppercase tracking-wider px-6 min-h-11 py-2.5 glow-effect bg-primary text-black font-bold">
                  Request a 30-Day Pilot Unit
                </Button>
              </Link>
              <Link href="/contact" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="w-full sm:w-auto font-mono text-xs uppercase tracking-wider px-6 min-h-11 py-2.5 border-border hover:border-primary text-white">
                  Speak With an Engineer
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>

      {/* Global Footer */}
      <Footer />
    </div>
  )
}
