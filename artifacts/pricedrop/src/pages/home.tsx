import { Link } from "wouter";
import { motion } from "framer-motion";
import { BellRing, ArrowRight, TrendingDown, Clock, ShieldCheck, CheckCircle2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: "easeOut" }
};

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1
    }
  }
};

export default function Home() {
  return (
    <div className="min-h-screen bg-background flex flex-col font-sans overflow-hidden">
      {/* Header */}
      <header className="px-6 h-20 flex items-center justify-between border-b border-border/40 backdrop-blur-md sticky top-0 z-50 bg-background/80">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BellRing className="h-5 w-5" />
          </div>
          <span className="font-bold text-xl tracking-tight text-foreground">
            PriceDrop
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/sign-in" className="text-sm font-medium text-foreground hover:text-primary transition-colors hidden sm:block">
            Sign In
          </Link>
          <Link href="/sign-up">
            <Button className="rounded-full shadow-sm">Get Started</Button>
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative pt-24 pb-32 px-6 lg:pt-36 lg:pb-40 overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background"></div>
          
          <div className="max-w-5xl mx-auto text-center">
            <motion.div
              initial="initial"
              animate="animate"
              variants={staggerContainer}
              className="space-y-8"
            >
              <motion.div variants={fadeInUp} className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
                <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse"></span>
                Now supporting Amazon India & Flipkart
              </motion.div>
              
              <motion.h1 variants={fadeInUp} className="text-5xl md:text-7xl font-extrabold tracking-tight text-foreground max-w-4xl mx-auto leading-[1.1]">
                Never Miss a <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-teal-400">Price Drop</span> Again.
              </motion.h1>
              
              <motion.p variants={fadeInUp} className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                Track Amazon India and Flipkart products. Set your target price. Get an instant email alert the moment prices fall. Your quiet assistant watching prices for you.
              </motion.p>
              
              <motion.div variants={fadeInUp} className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                <Link href="/sign-up">
                  <Button size="lg" className="rounded-full w-full sm:w-auto h-14 px-8 text-base shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all hover:-translate-y-1">
                    Start Tracking Free <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
                <Link href="#how-it-works">
                  <Button size="lg" variant="outline" className="rounded-full w-full sm:w-auto h-14 px-8 text-base bg-background/50 backdrop-blur-sm border-border hover:bg-accent">
                    See How It Works
                  </Button>
                </Link>
              </motion.div>
              
              <motion.div variants={fadeInUp} className="pt-12 flex items-center justify-center gap-8 opacity-60 grayscale">
                <div className="text-2xl font-bold font-serif tracking-tighter">amazon.in</div>
                <div className="text-2xl font-bold tracking-tighter italic">Flipkart</div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-24 px-6 bg-accent/30">
          <div className="max-w-5xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">How PriceDrop Works</h2>
              <p className="text-muted-foreground text-lg">Three simple steps to smarter shopping.</p>
            </div>
            
            <div className="grid md:grid-cols-3 gap-12 relative">
              <div className="hidden md:block absolute top-24 left-[16%] right-[16%] h-0.5 bg-gradient-to-r from-transparent via-border to-transparent -z-10"></div>
              
              {[
                {
                  step: "01",
                  title: "Paste Product URL",
                  desc: "Find something you want on Amazon India or Flipkart and copy the link into PriceDrop."
                },
                {
                  step: "02",
                  title: "Set Target Price",
                  desc: "Tell us how much you're willing to pay. We'll establish a tracker in one click."
                },
                {
                  step: "03",
                  title: "Get Notified Instantly",
                  desc: "We monitor prices every 2 hours and email you the moment it drops below your target."
                }
              ].map((item, i) => (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.2, duration: 0.5 }}
                  key={item.step} 
                  className="flex flex-col items-center text-center group"
                >
                  <div className="w-16 h-16 rounded-2xl bg-card border border-border shadow-sm flex items-center justify-center text-xl font-bold text-primary mb-6 group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                    {item.step}
                  </div>
                  <h3 className="text-xl font-semibold mb-3">{item.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Why Use This */}
        <section className="py-24 px-6">
          <div className="max-w-5xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-16 items-center">
              <motion.div 
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="space-y-8"
              >
                <div>
                  <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">Your Quiet Shopping Assistant</h2>
                  <p className="text-lg text-muted-foreground leading-relaxed">
                    Stop refreshing product pages and checking prices every day. Let automation do the heavy lifting so you never miss a lightning deal or festive sale again.
                  </p>
                </div>
                
                <ul className="space-y-6">
                  {[
                    { icon: TrendingDown, title: "Save Money Automatically", desc: "Buy when prices are lowest, without the daily effort of checking." },
                    { icon: Clock, title: "Monitored Every 2 Hours", desc: "Our system runs checks consistently throughout the day." },
                    { icon: ShieldCheck, title: "Trustworthy & Calm", desc: "No spam, no ads, no noise. Just an email when the price is right." }
                  ].map((feature, i) => (
                    <li key={i} className="flex gap-4 items-start">
                      <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mt-1">
                        <feature.icon className="h-6 w-6" />
                      </div>
                      <div>
                        <h4 className="text-lg font-semibold mb-1">{feature.title}</h4>
                        <p className="text-muted-foreground leading-relaxed">{feature.desc}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </motion.div>
              
              <motion.div 
                initial={{ opacity: 0, x: 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="relative"
              >
                <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-teal-400/20 blur-3xl -z-10 rounded-[3rem]"></div>
                <div className="bg-card border border-border shadow-xl rounded-3xl p-6 md:p-8 overflow-hidden">
                  {/* Mockup of dashboard card */}
                  <div className="flex justify-between items-start mb-6 pb-6 border-b border-border/50">
                    <div className="flex gap-4 items-center">
                      <div className="w-16 h-16 bg-muted rounded-xl flex items-center justify-center overflow-hidden">
                        <div className="w-10 h-10 bg-primary/20 rounded"></div>
                      </div>
                      <div>
                        <div className="h-5 w-40 bg-muted rounded mb-2"></div>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-500">Amazon</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div>
                      <div className="text-sm text-muted-foreground mb-1">Current Price</div>
                      <div className="text-2xl font-bold">₹1,249</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground mb-1">Target Price</div>
                      <div className="text-2xl font-bold text-primary">₹999</div>
                    </div>
                  </div>
                  
                  <div className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-500 p-4 rounded-xl flex items-start gap-3 border border-green-200 dark:border-green-900/30">
                    <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-sm">Target reached!</p>
                      <p className="text-xs opacity-90 mt-1">An email alert was sent 10 minutes ago.</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-24 px-6 bg-accent/30">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">Frequently Asked Questions</h2>
            </div>
            
            <Accordion type="single" collapsible className="w-full bg-card rounded-2xl border border-border shadow-sm px-6 py-2">
              {[
                {
                  q: "Which stores do you support?",
                  a: "Currently, we fully support tracking products on Amazon India (amazon.in) and Flipkart. We are working to add more regional stores in the future."
                },
                {
                  q: "How often are prices checked?",
                  a: "Our automated system checks the live price of every active tracked product exactly every 2 hours, 24/7."
                },
                {
                  q: "Is PriceDrop really free?",
                  a: "Yes! Creating an account, tracking products, and receiving email alerts is completely free."
                },
                {
                  q: "How will I be notified?",
                  a: "When a product's price drops to or below your target price, we instantly send an alert to the email address associated with your account."
                }
              ].map((faq, i) => (
                <AccordionItem key={i} value={`item-${i}`} className="border-border">
                  <AccordionTrigger className="text-left font-medium text-lg hover:no-underline hover:text-primary transition-colors py-5">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground leading-relaxed pb-6 text-base">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
        
        {/* CTA */}
        <section className="py-24 px-6">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-6">Ready to save money?</h2>
            <p className="text-xl text-muted-foreground mb-10">Join thousands of smart shoppers who never overpay.</p>
            <Link href="/sign-up">
              <Button size="lg" className="rounded-full h-14 px-10 text-lg shadow-lg hover:-translate-y-1 transition-transform">
                Create Free Account
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/50 py-12 px-6 bg-background">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <BellRing className="h-5 w-5 text-primary" />
            <span className="font-bold text-lg tracking-tight">PriceDrop</span>
          </div>
          <p className="text-muted-foreground text-sm text-center md:text-left">
            © {new Date().getFullYear()} PriceDrop. Built for smart shoppers.
          </p>
        </div>
      </footer>
    </div>
  );
}
