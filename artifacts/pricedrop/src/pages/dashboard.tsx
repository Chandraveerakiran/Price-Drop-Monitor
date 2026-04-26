import { useEffect, useState } from "react";
import { useLocation, Link } from "wouter";
import { useUser } from "@clerk/react";
import { motion, AnimatePresence } from "framer-motion";
import {
  useListTrackers,
  useGetDashboardStats,
  useGetStoreBreakdown,
  useListNotifications,
  useLookupProduct,
  useCreateTracker,
  useCheckTrackerNow,
  useDeleteTracker,
  getListTrackersQueryKey,
  getGetDashboardStatsQueryKey,
  getGetStoreBreakdownQueryKey,
  getListNotificationsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { formatPrice, relativeTime } from "@/lib/utils";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Clock,
  ExternalLink,
  HelpCircle,
  Lightbulb,
  LineChart,
  Loader2,
  PackageSearch,
  PauseCircle,
  PieChart,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Tag,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X
} from "lucide-react";
import type { Tracker, ProductInfo, StoreBreakdown } from "@workspace/api-client-react";
import { HelpDialog } from "@/components/help-dialog";

const PRO_TIP_KEY = "pricedrop_pro_tip_dismissed";

export default function Dashboard() {
  const { user } = useUser();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const { data: trackers, isLoading: isTrackersLoading } = useListTrackers();
  const { data: stats, isLoading: isStatsLoading } = useGetDashboardStats();
  const { data: storeBreakdown, isLoading: isStoreBreakdownLoading } = useGetStoreBreakdown();
  const { data: notifications, isLoading: isNotificationsLoading } = useListNotifications();

  const lookupProduct = useLookupProduct();
  const createTracker = useCreateTracker();
  const checkTracker = useCheckTrackerNow();
  const deleteTracker = useDeleteTracker();

  // Add Tracker State
  const [url, setUrl] = useState("");
  const [targetPrice, setTargetPrice] = useState("");
  const [nickname, setNickname] = useState("");
  const [step, setStep] = useState<"input" | "preview">("input");
  const [previewProduct, setPreviewProduct] = useState<ProductInfo | null>(null);

  // Delete Dialog State
  const [trackerToDelete, setTrackerToDelete] = useState<Tracker | null>(null);

  // Pro tip dismissal state
  const [proTipDismissed, setProTipDismissed] = useState(true);
  useEffect(() => {
    setProTipDismissed(localStorage.getItem(PRO_TIP_KEY) === "true");
  }, []);
  const dismissProTip = () => {
    localStorage.setItem(PRO_TIP_KEY, "true");
    setProTipDismissed(true);
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;

    try {
      const product = await lookupProduct.mutateAsync({ data: { url } });
      setPreviewProduct(product);
      setTargetPrice(Math.floor(product.currentPrice * 0.9).toString()); // Suggest 10% drop
      setStep("preview");
    } catch (err: any) {
      if (err?.code === "invalid_url" || err?.error?.includes("supported")) {
        toast({
          title: "Unsupported URL",
          description: "Only Amazon India and Flipkart product links are supported right now.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Couldn't fetch product",
          description: err?.error || "Please check the URL and try again.",
          variant: "destructive"
        });
      }
    }
  };

  const handleCreateTracker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewProduct || !targetPrice) return;

    try {
      const newTracker = await createTracker.mutateAsync({
        data: {
          url: previewProduct.productUrl,
          targetPrice: Number(targetPrice),
          nickname: nickname || undefined
        }
      });
      
      toast({
        title: "Tracker created!",
        description: `We'll watch ${previewProduct.title.substring(0, 40)}... for you.`,
      });

      // Reset form
      setUrl("");
      setTargetPrice("");
      setNickname("");
      setPreviewProduct(null);
      setStep("input");

      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: getListTrackersQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetStoreBreakdownQueryKey() });
    } catch (err: any) {
      if (err?.error?.includes("already tracking") || err?.code === "conflict") {
        toast({
          title: "Already tracking",
          description: "You are already tracking this product.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Failed to create tracker",
          description: err?.error || "Please try again.",
          variant: "destructive"
        });
      }
    }
  };

  const handleCheckNow = async (e: React.MouseEvent, id: string) => {
    e.preventDefault(); // prevent navigation if wrapped in link
    e.stopPropagation();
    try {
      await checkTracker.mutateAsync({ id });
      toast({
        title: "Price checked",
        description: "The latest price has been fetched.",
      });
      queryClient.invalidateQueries({ queryKey: getListTrackersQueryKey() });
    } catch (err: any) {
      toast({
        title: "Check failed",
        description: "Couldn't fetch the latest price. Will try again automatically later.",
        variant: "destructive"
      });
    }
  };

  const handleDelete = async () => {
    if (!trackerToDelete) return;
    try {
      await deleteTracker.mutateAsync({ id: trackerToDelete.id });
      toast({
        title: "Tracker deleted",
        description: "You will no longer receive alerts for this product.",
      });
      setTrackerToDelete(null);
      queryClient.invalidateQueries({ queryKey: getListTrackersQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetStoreBreakdownQueryKey() });
    } catch (err) {
      toast({
        title: "Failed to delete",
        description: "Something went wrong.",
        variant: "destructive"
      });
    }
  };

  const cancelAdd = () => {
    setStep("input");
    setPreviewProduct(null);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800/30"><Activity className="mr-1 h-3 w-3" /> Active</Badge>;
      case "triggered":
        return <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800/30"><CheckCircle2 className="mr-1 h-3 w-3" /> Reached</Badge>;
      case "paused":
        return <Badge variant="secondary" className="text-slate-500"><PauseCircle className="mr-1 h-3 w-3" /> Paused</Badge>;
      case "error":
        return <Badge variant="destructive"><AlertCircle className="mr-1 h-3 w-3" /> Error</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getStoreBadge = (store: string) => {
    const isAmazon = store === "amazon";
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${
        isAmazon 
          ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900/20 dark:text-amber-500 dark:border-amber-900/30" 
          : "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-500 dark:border-blue-900/30"
      }`}>
        {isAmazon ? "Amazon" : "Flipkart"}
      </span>
    );
  };

  return (
    <Layout>
      <div className="space-y-8 pb-12">
        {/* Welcome Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Hello, {user?.firstName || "there"} 👋
            </h1>
            <p className="text-muted-foreground mt-1 text-lg">
              Here's what your quiet assistant is watching today.
            </p>
          </div>
          {trackers && trackers.length === 0 && (
            <Button onClick={() => document.getElementById("add-tracker-form")?.focus()}>
              <Plus className="mr-2 h-4 w-4" /> Add your first tracker
            </Button>
          )}
        </div>

        {/* Pro Tip Banner — dismissible */}
        {!proTipDismissed && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Card className="border-amber-200 dark:border-amber-900/40 bg-gradient-to-r from-amber-50 to-amber-50/50 dark:from-amber-950/20 dark:to-amber-950/10">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <div className="shrink-0 w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 flex items-center justify-center">
                    <Lightbulb className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-amber-900 dark:text-amber-200 mb-1">
                      Pro tip: Test your email alerts in 30 seconds
                    </p>
                    <p className="text-sm text-amber-800/90 dark:text-amber-200/80 leading-relaxed">
                      Add any product and set a target price <strong>higher</strong> than the current price.
                      You'll receive an email instantly — perfect for confirming everything is wired up correctly.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <HelpDialog
                        trigger={
                          <Button variant="outline" size="sm" className="h-8 bg-white dark:bg-background gap-2">
                            <HelpCircle className="h-3.5 w-3.5" />
                            Read the full guide
                          </Button>
                        }
                      />
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-amber-700 dark:text-amber-500 hover:bg-amber-100 dark:hover:bg-amber-900/30 shrink-0"
                    onClick={dismissProTip}
                    aria-label="Dismiss tip"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between space-y-0 pb-2">
                <p className="text-sm font-medium text-muted-foreground">Active Trackers</p>
                <Activity className="h-4 w-4 text-primary" />
              </div>
              <div className="text-3xl font-bold">
                {isStatsLoading ? <Skeleton className="h-9 w-16" /> : stats?.totalActive || 0}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between space-y-0 pb-2">
                <p className="text-sm font-medium text-muted-foreground">Goals Reached</p>
                <CheckCircle2 className="h-4 w-4 text-amber-500" />
              </div>
              <div className="text-3xl font-bold">
                {isStatsLoading ? <Skeleton className="h-9 w-16" /> : stats?.totalTriggered || 0}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between space-y-0 pb-2">
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  Potential Savings
                  <Tooltip>
                    <TooltipTrigger><HelpCircle className="h-3.5 w-3.5 text-muted-foreground/70" /></TooltipTrigger>
                    <TooltipContent>Total difference between current price and target price across all active trackers.</TooltipContent>
                  </Tooltip>
                </p>
                <Wallet className="h-4 w-4 text-green-500" />
              </div>
              <div className="text-3xl font-bold text-green-600 dark:text-green-500">
                {isStatsLoading ? <Skeleton className="h-9 w-24" /> : formatPrice(stats?.totalPotentialSavings || 0)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between space-y-0 pb-2">
                <p className="text-sm font-medium text-muted-foreground">Alerts Sent</p>
                <BellRing className="h-4 w-4 text-purple-500" />
              </div>
              <div className="text-3xl font-bold">
                {isStatsLoading ? <Skeleton className="h-9 w-16" /> : stats?.totalAlertsSent || 0}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content Area */}
          <div className="lg:col-span-2 space-y-8">
            {/* Add Tracker Form */}
            <Card className="border-primary/20 shadow-md shadow-primary/5">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl flex items-center gap-2">
                  <PackageSearch className="h-5 w-5 text-primary" />
                  Add New Tracker
                </CardTitle>
                <CardDescription>
                  Paste an Amazon India or Flipkart URL to start tracking.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AnimatePresence mode="wait">
                  {step === "input" ? (
                    <motion.form 
                      key="input-form"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      onSubmit={handleLookup} 
                      className="flex flex-col sm:flex-row gap-3"
                    >
                      <div className="relative flex-1">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <Search className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <Input 
                          id="add-tracker-form"
                          value={url}
                          onChange={(e) => setUrl(e.target.value)}
                          placeholder="https://amazon.in/dp/..." 
                          className="pl-9 h-12"
                          required
                          disabled={lookupProduct.isPending}
                        />
                      </div>
                      <Button 
                        type="submit" 
                        size="lg" 
                        className="h-12 shrink-0 px-8"
                        disabled={lookupProduct.isPending || !url}
                      >
                        {lookupProduct.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <ArrowRight className="h-4 w-4 mr-2" />}
                        Fetch Product
                      </Button>
                    </motion.form>
                  ) : (
                    <motion.form 
                      key="preview-form"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      onSubmit={handleCreateTracker}
                      className="space-y-6"
                    >
                      <div className="flex gap-4 p-4 bg-muted/30 rounded-xl border border-border">
                        {previewProduct?.imageUrl ? (
                          <div className="w-16 h-16 rounded-md overflow-hidden bg-white shrink-0 flex items-center justify-center border border-border">
                            <img src={previewProduct.imageUrl} alt={previewProduct.title} className="max-w-full max-h-full object-contain" />
                          </div>
                        ) : (
                          <div className="w-16 h-16 rounded-md bg-muted flex items-center justify-center shrink-0 border border-border">
                            <ShoppingBag className="h-6 w-6 text-muted-foreground/50" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h4 className="font-medium text-sm line-clamp-2 leading-tight mb-1" title={previewProduct?.title}>
                            {previewProduct?.title}
                          </h4>
                          <div className="flex items-center gap-3 mt-2">
                            {getStoreBadge(previewProduct?.store || "amazon")}
                            <span className="font-bold text-lg">{formatPrice(previewProduct?.currentPrice || 0)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="target-price" className="flex items-center gap-1">
                            Target Price (₹)
                            <Tooltip>
                              <TooltipTrigger><HelpCircle className="h-3.5 w-3.5 text-muted-foreground" /></TooltipTrigger>
                              <TooltipContent>We'll email you when the price drops to this amount or lower. Tip: set it above the current price to test the alert instantly.</TooltipContent>
                            </Tooltip>
                          </Label>
                          <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                              <span className="text-muted-foreground">₹</span>
                            </div>
                            <Input 
                              id="target-price"
                              type="number"
                              min="1"
                              value={targetPrice}
                              onChange={(e) => setTargetPrice(e.target.value)}
                              placeholder="e.g. 999" 
                              className="pl-7"
                              required
                            />
                          </div>
                          {previewProduct && Number(targetPrice) >= previewProduct.currentPrice && (
                            <p className="text-xs text-amber-600 dark:text-amber-400">
                              Heads up: target is at or above the current price — you'll get an email alert immediately.
                            </p>
                          )}
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="nickname">Nickname (Optional)</Label>
                          <Input 
                            id="nickname"
                            value={nickname}
                            onChange={(e) => setNickname(e.target.value)}
                            placeholder="e.g. Birthday Gift" 
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-3 pt-2">
                        <Button 
                          type="submit" 
                          className="flex-1"
                          disabled={createTracker.isPending || !targetPrice}
                        >
                          {createTracker.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <PlayCircle className="h-4 w-4 mr-2" />}
                          Start Tracking
                        </Button>
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={cancelAdd}
                          disabled={createTracker.isPending}
                        >
                          Cancel
                        </Button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>

            {/* Trackers List */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <LineChart className="h-5 w-5 text-muted-foreground" />
                  Your Trackers
                </h3>
              </div>

              {isTrackersLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => (
                    <Skeleton key={i} className="h-24 w-full rounded-xl" />
                  ))}
                </div>
              ) : trackers && trackers.length > 0 ? (
                <div className="grid grid-cols-1 gap-4">
                  {trackers.map((tracker: Tracker, i: number) => (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      key={tracker.id}
                    >
                      <Card className="overflow-hidden hover:border-primary/30 transition-colors group cursor-pointer" onClick={() => setLocation(`/trackers/${tracker.id}`)}>
                        <div className="flex flex-col sm:flex-row">
                          {/* Image & Basic Info */}
                          <div className="flex flex-1 p-4 gap-4 items-center sm:items-start min-w-0">
                            {tracker.imageUrl ? (
                              <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 bg-white rounded-lg p-1 border border-border flex items-center justify-center">
                                <img src={tracker.imageUrl} alt={tracker.title} className="max-w-full max-h-full object-contain mix-blend-multiply" />
                              </div>
                            ) : (
                              <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 bg-muted rounded-lg border border-border flex items-center justify-center">
                                <ShoppingBag className="h-6 w-6 text-muted-foreground/30" />
                              </div>
                            )}
                            
                            <div className="flex flex-col flex-1 min-w-0 justify-center h-full">
                              <div className="flex items-center gap-2 mb-1">
                                {getStoreBadge(tracker.store)}
                                {tracker.nickname && (
                                  <Badge variant="outline" className="text-[10px] uppercase tracking-wider text-muted-foreground h-5 px-1.5"><Tag className="h-2.5 w-2.5 mr-1" />{tracker.nickname}</Badge>
                                )}
                              </div>
                              <h4 className="font-medium text-sm sm:text-base line-clamp-2 group-hover:text-primary transition-colors pr-4">
                                {tracker.title}
                              </h4>
                            </div>
                          </div>

                          {/* Pricing & Actions */}
                          <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between p-4 sm:pl-0 border-t sm:border-t-0 sm:border-l border-border bg-muted/10 sm:min-w-[200px]">
                            <div className="flex items-center gap-2 sm:hidden">
                              {getStatusBadge(tracker.status)}
                            </div>
                            
                            <div className="flex flex-col sm:items-end w-full">
                              <div className="hidden sm:block mb-2">
                                {getStatusBadge(tracker.status)}
                              </div>
                              
                              <div className="flex sm:flex-col items-center sm:items-end gap-3 sm:gap-1 w-full justify-end">
                                <div className="text-right">
                                  <div className="text-xs text-muted-foreground mb-0.5">Current</div>
                                  <div className="font-bold text-lg leading-none">{formatPrice(tracker.currentPrice)}</div>
                                </div>
                                <div className="text-muted-foreground hidden sm:block">→</div>
                                <div className="text-right">
                                  <div className="text-xs text-muted-foreground mb-0.5">Target</div>
                                  <div className="font-semibold text-primary leading-none">{formatPrice(tracker.targetPrice)}</div>
                                </div>
                              </div>
                            </div>
                            
                            <div className="hidden sm:flex items-center gap-1 mt-auto pt-4 w-full justify-end">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                    onClick={(e) => handleCheckNow(e, tracker.id)}
                                    disabled={checkTracker.isPending && checkTracker.variables?.id === tracker.id}
                                  >
                                    <RefreshCw className={`h-4 w-4 ${checkTracker.isPending && checkTracker.variables?.id === tracker.id ? "animate-spin" : ""}`} />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Check price now</TooltipContent>
                              </Tooltip>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button 
                                    variant="ghost" 
                                    size="icon" 
                                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setTrackerToDelete(tracker);
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Delete tracker</TooltipContent>
                              </Tooltip>
                            </div>
                          </div>
                        </div>
                        
                        {/* Mobile quick actions */}
                        <div className="flex sm:hidden border-t border-border">
                           <Button 
                              variant="ghost" 
                              className="flex-1 h-10 rounded-none text-muted-foreground"
                              onClick={(e) => handleCheckNow(e, tracker.id)}
                              disabled={checkTracker.isPending && checkTracker.variables?.id === tracker.id}
                            >
                              <RefreshCw className={`h-4 w-4 mr-2 ${checkTracker.isPending && checkTracker.variables?.id === tracker.id ? "animate-spin" : ""}`} />
                              Check Now
                            </Button>
                            <div className="w-px bg-border my-2"></div>
                            <Button 
                              variant="ghost" 
                              className="flex-1 h-10 rounded-none text-muted-foreground hover:text-destructive"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setTrackerToDelete(tracker);
                              }}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </Button>
                        </div>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <Card className="border-dashed bg-muted/20">
                  <CardContent className="flex flex-col items-center justify-center p-12 text-center">
                    <div className="h-16 w-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-4">
                      <Target className="h-8 w-8" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">No trackers yet</h3>
                    <p className="text-muted-foreground max-w-md mb-6">
                      Paste an Amazon India or Flipkart product URL in the box above to start monitoring prices.
                      First time? Open the help guide for a step-by-step walkthrough.
                    </p>
                    <div className="flex flex-wrap gap-2 justify-center">
                      <Button onClick={() => document.getElementById("add-tracker-form")?.focus()}>
                        <Plus className="mr-2 h-4 w-4" />
                        Add Your First Tracker
                      </Button>
                      <HelpDialog
                        trigger={
                          <Button variant="outline">
                            <HelpCircle className="mr-2 h-4 w-4" />
                            How to copy a URL
                          </Button>
                        }
                      />
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <PieChart className="h-4 w-4 text-muted-foreground" />
                  Store Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isStoreBreakdownLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : storeBreakdown && storeBreakdown.length > 0 ? (
                  <div className="space-y-3">
                    {storeBreakdown.map((store: StoreBreakdown) => (
                      <div key={store.store} className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/30">
                        <div className="flex items-center gap-3">
                          {getStoreBadge(store.store)}
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">{store.trackerCount} <span className="text-xs font-normal text-muted-foreground">trackers</span></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">No active trackers</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <BellRing className="h-4 w-4 text-muted-foreground" />
                  Recent Alerts
                </CardTitle>
              </CardHeader>
              <CardContent className="px-0 sm:px-6">
                {isNotificationsLoading ? (
                  <div className="space-y-4 px-6">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="flex gap-3">
                        <Skeleton className="h-10 w-10 rounded-md shrink-0" />
                        <div className="space-y-2 flex-1">
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-3 w-1/2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : notifications && notifications.length > 0 ? (
                  <div className="divide-y divide-border border-y border-border sm:border-none">
                    {notifications.slice(0, 5).map((notification) => (
                      <Link key={notification.id} href={`/trackers/${notification.trackerId}`}>
                        <div className="flex gap-3 py-3 px-4 sm:px-0 hover:bg-muted/50 transition-colors cursor-pointer group">
                          {notification.imageUrl ? (
                            <div className="w-12 h-12 rounded bg-white p-1 border border-border shrink-0 flex items-center justify-center">
                              <img src={notification.imageUrl} alt="" className="max-w-full max-h-full object-contain mix-blend-multiply" />
                            </div>
                          ) : (
                            <div className="w-12 h-12 rounded bg-muted border border-border shrink-0 flex items-center justify-center">
                              <BellRing className="h-5 w-5 text-muted-foreground/50" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium line-clamp-1 group-hover:text-primary transition-colors" title={notification.title}>
                              {notification.title}
                            </p>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-xs font-semibold text-green-600 dark:text-green-500 flex items-center">
                                <ArrowDownRight className="h-3 w-3 mr-0.5" />
                                {formatPrice(notification.priceAtAlert)}
                              </span>
                              <span className="text-xs text-muted-foreground flex items-center">
                                <Clock className="h-3 w-3 mr-1" />
                                {relativeTime(notification.sentAt)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 text-center px-4">
                    <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-3">
                      <BellRing className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground">You haven't received any price drop alerts yet.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Dialog open={!!trackerToDelete} onOpenChange={(open) => !open && setTrackerToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Tracker?</DialogTitle>
            <DialogDescription>
              Are you sure you want to stop tracking <strong>{trackerToDelete?.title}</strong>? You will no longer receive price drop alerts for this product.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setTrackerToDelete(null)} disabled={deleteTracker.isPending}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteTracker.isPending}>
              {deleteTracker.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Trash2 className="h-4 w-4 mr-2" />}
              Yes, Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}

// Ensure Target icon is imported for the empty state
function Target(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  )
}
