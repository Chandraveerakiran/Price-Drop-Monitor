import { motion } from "framer-motion";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Copy, ArrowRight, MousePointerClick, Bell, Target, Lightbulb, HelpCircle, Mail, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { HelpDialog } from "@/components/help-dialog";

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

        {/* Demo Tip */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9, duration: 0.5 }}
          className="mb-12"
        >
          <Card className="border-amber-200 dark:border-amber-900/40 bg-gradient-to-r from-amber-50 to-amber-50/50 dark:from-amber-950/20 dark:to-amber-950/10">
            <CardContent className="p-6 md:p-8 flex flex-col md:flex-row items-start gap-5">
              <div className="shrink-0 w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 flex items-center justify-center">
                <Lightbulb className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-amber-900 dark:text-amber-200 mb-2">
                  Want to see an email alert immediately?
                </h3>
                <p className="text-amber-800/90 dark:text-amber-200/80 leading-relaxed mb-4">
                  When adding your first tracker, set the target price <strong>higher</strong> than the current price.
                  The system treats it as an instant price drop and emails you within seconds. Great for testing — and
                  for showing the project to friends, teachers, or clients.
                </p>
                <div className="flex flex-wrap gap-2">
                  <HelpDialog
                    trigger={
                      <Button variant="outline" size="sm" className="bg-white dark:bg-background gap-2">
                        <HelpCircle className="h-4 w-4" />
                        Open the full guide
                      </Button>
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Quick stats / what to expect */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0, duration: 0.5 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12"
        >
          {[
            { icon: Clock, label: "Checked every", value: "2 hours" },
            { icon: Mail, label: "Alert delivered via", value: "Email" },
            { icon: Target, label: "Stores supported", value: "Amazon & Flipkart" },
          ].map((s, i) => (
            <div
              key={i}
              className="flex items-center gap-3 p-4 rounded-xl bg-card border border-border/60"
            >
              <div className="shrink-0 w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <s.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs text-muted-foreground">{s.label}</div>
                <div className="font-semibold text-sm truncate">{s.value}</div>
              </div>
            </div>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.1, duration: 0.5 }}
          className="flex flex-col sm:flex-row gap-3 items-center justify-center"
        >
          <Link href="/dashboard">
            <Button size="lg" className="rounded-full h-14 px-8 text-lg shadow-lg hover:-translate-y-1 transition-transform group w-full sm:w-auto">
              Go to Dashboard
              <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
          <HelpDialog
            trigger={
              <Button variant="outline" size="lg" className="rounded-full h-14 px-8 text-lg w-full sm:w-auto">
                <HelpCircle className="mr-2 h-5 w-5" />
                Need help first?
              </Button>
            }
          />
        </motion.div>
      </div>
    </Layout>
  );
}
