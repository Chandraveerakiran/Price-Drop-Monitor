import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  HelpCircle,
  Copy,
  Check,
  Lightbulb,
  ShoppingCart,
  Target,
  Mail,
  Clock,
  Smartphone,
  Globe,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const SAMPLE_URLS = {
  amazon: "https://www.amazon.in/dp/B09G9D8KRQ",
  flipkart: "https://www.flipkart.com/apple-iphone-15-blue-128-gb/p/itmbf14ef54f645d",
};

function CopyButton({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast({ title: "Copied to clipboard", description: "Paste it into the URL field on your dashboard." });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "Couldn't copy", description: "Please copy manually.", variant: "destructive" });
    }
  };
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleCopy}
      className="gap-2 shrink-0"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
      {label || (copied ? "Copied" : "Copy")}
    </Button>
  );
}

interface HelpDialogProps {
  trigger?: React.ReactNode;
  defaultOpen?: boolean;
}

export function HelpDialog({ trigger, defaultOpen }: HelpDialogProps) {
  const [open, setOpen] = useState(defaultOpen || false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="gap-2">
            <HelpCircle className="h-4 w-4" />
            <span className="hidden sm:inline">Help</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">How PriceDrop Works</DialogTitle>
          <DialogDescription>
            Everything you need to start tracking prices and saving money.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="quick-start" className="mt-4">
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="quick-start">Quick Start</TabsTrigger>
            <TabsTrigger value="copy-url">Copy URL Guide</TabsTrigger>
            <TabsTrigger value="faq">FAQ</TabsTrigger>
          </TabsList>

          {/* QUICK START */}
          <TabsContent value="quick-start" className="space-y-5 mt-5">
            <div className="space-y-4">
              {[
                {
                  icon: ShoppingCart,
                  title: "1. Find a product",
                  desc: "Open Amazon India or Flipkart, find the product you want to buy.",
                },
                {
                  icon: Copy,
                  title: "2. Copy the product link",
                  desc: "Tap the share button and choose 'Copy link', or copy from your browser's address bar.",
                },
                {
                  icon: Target,
                  title: "3. Paste & set target price",
                  desc: "Come back to your Dashboard, paste the link, and tell us the price you want to pay.",
                },
                {
                  icon: Mail,
                  title: "4. Wait for the email",
                  desc: "We check the price every 2 hours. The moment it drops to your target, we email you instantly.",
                },
              ].map((s, i) => (
                <div key={i} className="flex gap-4 p-4 rounded-xl bg-muted/40 border border-border/50">
                  <div className="shrink-0 w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                    <s.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">{s.title}</h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-amber-200 dark:border-amber-900/40 bg-amber-50 dark:bg-amber-950/20 p-4">
              <div className="flex gap-3">
                <Lightbulb className="h-5 w-5 text-amber-600 dark:text-amber-500 shrink-0 mt-0.5" />
                <div className="text-sm space-y-2">
                  <p className="font-semibold text-amber-900 dark:text-amber-300">Want to test the email alert right now?</p>
                  <p className="text-amber-800 dark:text-amber-200/90 leading-relaxed">
                    When adding a tracker, set the target price <strong>higher</strong> than the current price.
                    The system will instantly recognize it as a "price drop" and send you an email within seconds.
                    Perfect for demos and confirming everything works!
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* COPY URL GUIDE */}
          <TabsContent value="copy-url" className="space-y-5 mt-5">
            <p className="text-sm text-muted-foreground">
              Not sure how to copy a product link? Here's exactly how to do it.
            </p>

            <div className="space-y-4">
              <div className="border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-primary" />
                  <h4 className="font-semibold">On the Amazon / Flipkart mobile app</h4>
                </div>
                <ol className="text-sm space-y-1.5 text-muted-foreground list-decimal list-inside">
                  <li>Open the product page</li>
                  <li>Tap the <strong>Share</strong> icon (usually top-right corner)</li>
                  <li>Choose <strong>Copy link</strong> or <strong>Copy to clipboard</strong></li>
                  <li>Come back to PriceDrop and paste it</li>
                </ol>
              </div>

              <div className="border border-border rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-primary" />
                  <h4 className="font-semibold">On a desktop browser</h4>
                </div>
                <ol className="text-sm space-y-1.5 text-muted-foreground list-decimal list-inside">
                  <li>Open the product page in your browser</li>
                  <li>Click the address bar at the top</li>
                  <li>Press <kbd className="px-1.5 py-0.5 text-xs rounded border bg-muted">Ctrl</kbd> + <kbd className="px-1.5 py-0.5 text-xs rounded border bg-muted">C</kbd> (or <kbd className="px-1.5 py-0.5 text-xs rounded border bg-muted">⌘</kbd> + <kbd className="px-1.5 py-0.5 text-xs rounded border bg-muted">C</kbd> on Mac)</li>
                  <li>Paste it into PriceDrop</li>
                </ol>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="font-semibold text-sm">Sample link format (yours will look similar):</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50 border border-border">
                  <span className="text-xs font-mono text-muted-foreground truncate flex-1">{SAMPLE_URLS.amazon}</span>
                  <CopyButton value={SAMPLE_URLS.amazon} />
                </div>
                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50 border border-border">
                  <span className="text-xs font-mono text-muted-foreground truncate flex-1">{SAMPLE_URLS.flipkart}</span>
                  <CopyButton value={SAMPLE_URLS.flipkart} />
                </div>
                <p className="text-xs text-muted-foreground italic">
                  These are example formats. Use your own product link for real tracking.
                </p>
              </div>
            </div>
          </TabsContent>

          {/* FAQ */}
          <TabsContent value="faq" className="mt-5">
            <Accordion type="single" collapsible className="w-full">
              {[
                {
                  q: "Which stores can I track?",
                  a: "Right now, PriceDrop fully supports Amazon India (amazon.in) and Flipkart. More stores are on the way.",
                },
                {
                  q: "How often do you check the price?",
                  a: "Our system automatically checks every active tracker once every 2 hours. You can also click 'Check Now' on any tracker for an on-demand update.",
                },
                {
                  q: "When will I get an email?",
                  a: "The instant the live price drops to or below your target price, you'll receive an email at the address you signed up with. Check your spam folder if you don't see it within a couple of minutes.",
                },
                {
                  q: "Can I track the same product more than once?",
                  a: "No — each product can have only one tracker per account. To change your target, open the tracker and edit it.",
                },
                {
                  q: "How do I stop receiving alerts for a product?",
                  a: "Open your Dashboard, find the tracker, and click the trash icon to delete it. You'll stop receiving alerts immediately.",
                },
                {
                  q: "Is PriceDrop free to use?",
                  a: "Yes — creating an account, tracking products, and receiving email alerts is completely free.",
                },
                {
                  q: "Why did I get an alert immediately after adding a tracker?",
                  a: "If your target price was at or above the current price when you added the tracker, the system considered the goal already met and sent the alert right away. This is also a great way to test that emails are working!",
                },
              ].map((faq, i) => (
                <AccordionItem key={i} value={`faq-${i}`}>
                  <AccordionTrigger className="text-left text-sm font-medium hover:no-underline hover:text-primary">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </TabsContent>
        </Tabs>

        <div className="flex items-center justify-between pt-4 mt-2 border-t border-border text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> Updated every 2 hours</span>
          <Button onClick={() => setOpen(false)} size="sm">Got it</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
