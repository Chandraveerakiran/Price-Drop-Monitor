import { motion } from "framer-motion";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Copy, ArrowRight, MousePointerClick, Bell, Target } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function Onboarding() {
  const steps = [
    {
      icon: Copy,
      title: "Find a product you want",
      desc: "Go to Amazon India or Flipkart on your browser or phone app, find the product you want to buy, and copy its share link or URL.",
      color: "text-blue-500",
      bgColor: "bg-blue-500/10"
    },
    {
      icon: MousePointerClick,
      title: "Paste it in PriceDrop",
      desc: "Come back to your PriceDrop dashboard, paste the URL into the 'Add New Tracker' form, and we'll automatically fetch the product details.",
      color: "text-teal-500",
      bgColor: "bg-teal-500/10"
    },
    {
      icon: Target,
      title: "Set your target price",
      desc: "Tell us exactly how much you're willing to pay (e.g., ₹999 for a ₹1,249 product).",
      color: "text-primary",
      bgColor: "bg-primary/10"
    },
    {
      icon: Bell,
      title: "Relax and wait for alerts",
      desc: "Our system checks the live price every 2 hours. The moment it hits your target, we'll email you immediately so you can grab the deal.",
      color: "text-purple-500",
      bgColor: "bg-purple-500/10"
    }
  ];

  return (
    <Layout>
      <div className="max-w-3xl mx-auto py-8 md:py-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight mb-4 text-foreground">
            Welcome to PriceDrop
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground">
            Here is how your new quiet shopping assistant works.
          </p>
        </motion.div>

        <div className="space-y-6 relative mb-12">
          {/* Connecting line */}
          <div className="hidden md:block absolute left-[3.25rem] top-8 bottom-8 w-px bg-border/50 -z-10" />

          {steps.map((step, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.15 + 0.3, duration: 0.5 }}
            >
              <Card className="border-border shadow-sm hover:shadow-md transition-shadow duration-300">
                <CardContent className="p-6 md:p-8 flex flex-col md:flex-row items-start gap-6">
                  <div className={`shrink-0 w-14 h-14 rounded-full ${step.bgColor} ${step.color} flex items-center justify-center ring-8 ring-background`}>
                    <step.icon className="h-7 w-7" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-muted-foreground mb-1 uppercase tracking-wider">
                      Step 0{index + 1}
                    </div>
                    <h3 className="text-xl md:text-2xl font-bold mb-2">{step.title}</h3>
                    <p className="text-muted-foreground text-base md:text-lg leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.5 }}
          className="flex justify-center"
        >
          <Link href="/dashboard">
            <Button size="lg" className="rounded-full h-14 px-8 text-lg shadow-lg hover:-translate-y-1 transition-transform group">
              Go to Dashboard
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </motion.div>
      </div>
    </Layout>
  );
}
