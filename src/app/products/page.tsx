import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import HardwareSensingProduct from '@/components/products/HardwareSensingProduct'
import { ArrowRight, ExternalLink } from 'lucide-react'

export const metadata = {
  title: "Flagship Products & Offerings | 22-Automations",
  description: "Explore 22-Automations flagship offerings: IndusEye RS3 24 GHz FMCW radar sensing hardware for auto spas, car washes, and fleet bays, AI training for 6-axis robot arms, predictive maintenance for industries, and a retail POS that also takes crypto."
}

export default function Products() {
  const products = [
    {
      title: "IndusEye RS3",
      category: "Industrial Radar & Access Hardware",
      description: "Millimeter-wave 24 GHz FMCW radar sensing and access unit with integrated cat-eye HD optical tracking, ambient light sensing, and 1000 lb holding force rating for auto spas, fleet bays, and high-duty industrial entrances.",
      image: "/assets/products/product-enclosed.png",
      features: ["24 GHz FMCW Radar", "HD Cat-Eye Optical Camera", "Light-Sensor Relay Logic", "1000 lb Holding Force Rating"],
      benefits: ["Steam & detergent foam immune", "Zero optical false triggers", "Toolless 5-minute field swap"],
      price: "Evaluation Pilot / Volume RFQ",
      link: "/products/sensing-unit",
      isHardware: true
    },
    {
      title: "AI Training for 6-Axis Robot Arms",
      category: "Robotic AI Training",
      description: "Job-specific AI training and commissioning for 6-axis industrial robot arms. We teach your robot cell to weld, paint, palletize, or tend machines, with vision-guided paths that adapt to real parts.",
      image: "https://images.unsplash.com/photo-1647427060118-4911c9821b82?w=600&h=400&fit=crop",
      features: ["Robotic Welding (MIG/TIG/Spot)", "Spray Painting & Coating", "Pick, Place & Palletizing", "Machine Tending & Finishing"],
      benefits: ["Consistent weld and finish quality", "Less rework, overspray, and scrap", "Simulation-tested before on-site commissioning"],
      price: "Per-Cell Project Quote",
      link: "/#ai-training",
      isHardware: false
    },
    {
      title: "Predictive Maintenance For Industries",
      category: "Industrial Reliability",
      description: "AI models that watch vibration, temperature, current, and PLC data to predict motor, bearing, gearbox, and robot joint failures before they stop production.",
      image: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=600&h=400&fit=crop",
      features: ["Vibration & Thermal Sensing", "Failure Prediction (RUL) Models", "PLC / SCADA / OPC UA", "Live Health Dashboards"],
      benefits: ["Fewer unplanned breakdowns", "Repairs planned around production", "Longer equipment life"],
      price: "Plant Assessment / Annual Plan",
      link: "/#predictive-maintenance",
      isHardware: false
    },
    {
      title: "Retail POS with Crypto",
      category: "Retail POS",
      description: "A retail POS from an Ontario team that also takes crypto. Card payments are powered by Helcim: Interac debit from 9¢ (12¢ tap) and credit at interchange-plus. Crypto runs on our own checkout.",
      image: "/assets/products/pos-terminal.png",
      features: ["Tap & Chip", "Apple & Google Pay", "Crypto Payments", "Interchange-Plus"],
      benefits: ["Hardware $1,199 one-time", "Software $599 one-time or $49.92/mo for 12 months", "Hardware + software: 1 year replacement & support"],
      price: "From $1,199",
      link: "",
      isHardware: false
    }
  ]

  const stats = [
    { value: "24 GHz", label: "Millimeter-Wave Radar" },
    { value: "1000 lb", label: "Holding Force Rated" },
    { value: "99.9%", label: "Hardware Reliability" },
    { value: "24/7", label: "Industrial Support" }
  ]

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      {/* Navigation */}
      <Navbar />

      {/* Featured Flagship Product Section: IndusEye RS3 */}
      <div className="pt-24 border-b border-border/40">
        <HardwareSensingProduct />
      </div>

      {/* Stats Section */}
      <section className="py-20 px-6 bg-secondary/10">
        <div className="container mx-auto max-w-6xl">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat, index) => (
              <Card key={index} className="tech-border bg-card/40 text-center hover:border-primary/50 transition-all duration-300">
                <CardContent className="p-4 sm:p-6">
                  <div className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-mono text-gradient mb-2 break-words">{stat.value}</div>
                  <div className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{stat.label}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Complete Products Catalog Grid */}
      <section className="py-20 px-6" id="catalog">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16 space-y-3">
            <div className="text-xs font-mono uppercase tracking-wider text-primary">Flagship B2B Offerings</div>
            <h2 className="text-4xl md:text-5xl font-bold text-white tracking-tight">
              Robot AI Training, Predictive Maintenance &amp; Radar Hardware
            </h2>
            <p className="text-base text-muted-foreground max-w-2xl mx-auto">
              Robots trained for the job, machines that warn before they fail, and access sensing that never false-triggers.
            </p>
          </div>

          <div id="ai-training" className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {products.map((product, index) => (
              <Card key={index} className="tech-border bg-card/40 hover:bg-card/70 hover:border-primary/50 transition-all duration-300 group overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="relative overflow-hidden aspect-video bg-black/40 flex items-center justify-center">
                    <img
                      src={product.image}
                      alt={product.title}
                      className="w-full h-full object-contain p-2 transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute top-3 left-3">
                      <Badge variant="secondary" className="bg-black/70 backdrop-blur-md text-[11px] font-mono border border-white/10">
                        {product.category}
                      </Badge>
                    </div>
                    <div className="absolute top-3 right-3">
                      <Badge className="bg-primary/90 text-primary-foreground font-mono text-[11px] backdrop-blur-sm">
                        {product.price}
                      </Badge>
                    </div>
                  </div>

                  <CardHeader>
                    <CardTitle className="text-xl text-white group-hover:text-primary transition-colors flex items-center justify-between">
                      <span>{product.title}</span>
                      {product.isHardware && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-primary/20 text-primary uppercase">
                          Hardware
                        </span>
                      )}
                    </CardTitle>
                    <CardDescription className="text-xs text-muted-foreground leading-relaxed">
                      {product.description}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {/* Features */}
                    <div>
                      <div className="text-xs font-mono font-semibold text-primary mb-2 uppercase tracking-wider">Key Specifications:</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {product.features.map((feature, featureIndex) => (
                          <div key={featureIndex} className="text-xs text-muted-foreground flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 bg-primary rounded-full shrink-0" />
                            <span className="truncate">{feature}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Benefits */}
                    <div>
                      <div className="text-xs font-mono font-semibold text-accent mb-2 uppercase tracking-wider">Operational Benefits:</div>
                      <div className="space-y-1">
                        {product.benefits.map((benefit, benefitIndex) => (
                          <div key={benefitIndex} className="text-xs text-muted-foreground flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 bg-accent rounded-full shrink-0" />
                            <span>{benefit}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </div>

                <div className="p-6 pt-0">
                  <div className="flex gap-2 border-t border-border/40 pt-4">
                    {product.link ? (
                      <Link href={product.link} className="flex-1">
                        <Button variant="default" size="sm" className="w-full text-xs font-bold gap-1">
                          {product.isHardware ? 'IndusEye RS3 Deep Dive' : 'Learn More'} <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    ) : (
                      <Link href="/contact" className="flex-1">
                        <Button variant="default" size="sm" className="w-full text-xs font-bold gap-1">
                          Enquire <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    )}
                    <Link href="/contact" className="flex-1">
                      <Button variant="outline" size="sm" className="w-full text-xs font-medium border-border/80 hover:border-primary/50">
                        Consultation
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Enterprise Custom Engineering Section */}
      <section className="py-20 px-6 bg-secondary/10">
        <div className="container mx-auto max-w-4xl">
          <Card className="tech-border bg-card/60 glow-effect text-center p-8 sm:p-12 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-mono uppercase tracking-wider mx-auto">
              Custom Industrial Engineering
            </div>
            <h3 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Need <span className="text-gradient">Custom</span> Sensing or Robotics?
            </h3>
            <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              From PCB spin-outs to proprietary sensor enclosures and cloud IoT gateways, our Ontario-based engineering team designs, builds, and deploys turn-key hardware systems.
            </p>
            <div className="grid sm:grid-cols-3 gap-6 pt-4 text-left">
              <div className="p-4 rounded-lg bg-card/40 border border-border/40">
                <div className="text-sm font-bold text-primary mb-1">Embedded Firmware</div>
                <p className="text-xs text-muted-foreground">ESP32-S3, STM32, CAN Bus, and Modbus RTU integration.</p>
              </div>
              <div className="p-4 rounded-lg bg-card/40 border border-border/40">
                <div className="text-sm font-bold text-accent mb-1">Tooling &amp; Enclosures</div>
                <p className="text-xs text-muted-foreground">Rapid 3D prototype to injection molded recycled polymer housings.</p>
              </div>
              <div className="p-4 rounded-lg bg-card/40 border border-border/40">
                <div className="text-sm font-bold text-primary mb-1">On-Site Commissioning</div>
                <p className="text-xs text-muted-foreground">Direct installation and calibration across the GTA and Ontario.</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <Link href="/products/sensing-unit" className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto text-sm font-bold px-6 min-h-11 py-2.5 glow-effect">
                  Request a 30-Day Pilot Unit
                </Button>
              </Link>
              <Link href="/contact" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="w-full sm:w-auto text-sm font-bold px-6 min-h-11 py-2.5 border-border hover:border-primary">
                  Speak With an Engineer
                </Button>
              </Link>
            </div>
            <div className="text-xs font-mono text-muted-foreground border-t border-border/40 pt-6">
              Engineering desk:{' '}
              <a href="mailto:ashutoshmodh@22automations.ca" className="text-primary hover:underline font-semibold mx-1">
                ashutoshmodh@22automations.ca
              </a>{' '}
              | Tel:{' '}
              <a href="tel:4378084197" className="text-primary hover:underline font-semibold mx-1">
                +1 (437) 808-4197
              </a>
            </div>
          </Card>
        </div>
      </section>

      {/* Global Footer */}
      <Footer />
    </div>
  )
}
