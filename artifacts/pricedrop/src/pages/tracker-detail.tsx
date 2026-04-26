import { useState, useEffect, useRef } from "react";
import { useParams, Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  ReferenceLine
} from "recharts";
import {
  useGetTracker,
  useUpdateTracker,
  useDeleteTracker,
  useCheckTrackerNow,
  getGetTrackerQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { formatPrice, relativeTime } from "@/lib/utils";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Activity,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  HelpCircle,
  History,
  Loader2,
  PauseCircle,
  PlayCircle,
  Pencil,
  RefreshCw,
  ShoppingBag,
  Tag,
  Trash2,
  TrendingDown
} from "lucide-react";

export default function TrackerDetail() {
  const params = useParams();
  const id = params.id as string;
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: tracker, isLoading, isError } = useGetTracker(id, {
    query: { enabled: !!id, queryKey: getGetTrackerQueryKey(id) }
  });

  const updateTracker = useUpdateTracker();
  const deleteTracker = useDeleteTracker();
  const checkTrackerNow = useCheckTrackerNow();

  const [isEditing, setIsEditing] = useState(false);
  const [editTargetPrice, setEditTargetPrice] = useState("");
  const [editNickname, setEditNickname] = useState("");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Set initial edit values when tracker loads
  const initRef = useRef(false);
  useEffect(() => {
    if (tracker && !initRef.current) {
      setEditTargetPrice(tracker.targetPrice.toString());
      setEditNickname(tracker.nickname || "");
      initRef.current = true;
    }
  }, [tracker]);

  const handleSaveEdit = async () => {
    if (!editTargetPrice) return;
    
    try {
      await updateTracker.mutateAsync({
        id,
        data: {
          targetPrice: Number(editTargetPrice),
          nickname: editNickname || null
        }
      });
      
      toast({
        title: "Tracker updated",
        description: "Your target price has been updated.",
      });
      
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: getGetTrackerQueryKey(id) });
    } catch (err: any) {
      toast({
        title: "Update failed",
        description: err?.error || "Could not update tracker.",
        variant: "destructive"
      });
    }
  };

  const handleToggleStatus = async () => {
    if (!tracker) return;
    
    const newStatus = tracker.status === "paused" ? "active" : "paused";
    
    try {
      await updateTracker.mutateAsync({
        id,
        data: { status: newStatus }
      });
      
      toast({
        title: newStatus === "active" ? "Tracker resumed" : "Tracker paused",
        description: newStatus === "active" ? "We are monitoring this price again." : "We will stop checking this price until you resume.",
      });
      
      queryClient.invalidateQueries({ queryKey: getGetTrackerQueryKey(id) });
    } catch (err) {
      toast({
        title: "Action failed",
        description: "Could not change status.",
        variant: "destructive"
      });
    }
  };

  const handleDelete = async () => {
    try {
      await deleteTracker.mutateAsync({ id });
      toast({
        title: "Tracker deleted",
        description: "You will no longer receive alerts for this product.",
      });
      setLocation("/dashboard");
    } catch (err) {
      toast({
        title: "Delete failed",
        description: "Could not delete tracker.",
        variant: "destructive"
      });
    }
  };

  const handleCheckNow = async () => {
    try {
      await checkTrackerNow.mutateAsync({ id });
      toast({
        title: "Price checked",
        description: "The latest price has been fetched.",
      });
      queryClient.invalidateQueries({ queryKey: getGetTrackerQueryKey(id) });
    } catch (err) {
      toast({
        title: "Check failed",
        description: "Could not fetch the latest price right now.",
        variant: "destructive"
      });
    }
  };

  if (isError) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="h-16 w-16 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mb-4">
            <Activity className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Tracker not found</h2>
          <p className="text-muted-foreground mb-6">This tracker may have been deleted or you don't have access to it.</p>
          <Link href="/dashboard">
            <Button><ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  if (isLoading || !tracker) {
    return (
      <Layout>
        <div className="space-y-6">
          <div className="flex items-center gap-4 mb-8">
            <Skeleton className="h-10 w-10 rounded-full" />
            <Skeleton className="h-8 w-48" />
          </div>
          <Skeleton className="h-64 w-full rounded-xl" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Skeleton className="h-80 w-full rounded-xl md:col-span-2" />
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        </div>
      </Layout>
    );
  }

  // Format data for chart
  const chartData = tracker.history?.map(p => ({
    time: new Date(p.checkedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
    price: p.price,
    date: new Date(p.checkedAt)
  })).sort((a, b) => a.date.getTime() - b.date.getTime()) || [];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800/30"><Activity className="mr-1 h-3 w-3" /> Active</Badge>;
      case "triggered":
        return <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800/30"><CheckCircle2 className="mr-1 h-3 w-3" /> Target Reached</Badge>;
      case "paused":
        return <Badge variant="secondary" className="text-slate-500"><PauseCircle className="mr-1 h-3 w-3" /> Paused</Badge>;
      case "error":
        return <Badge variant="destructive"><AlertCircle className="mr-1 h-3 w-3" /> Error</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <Layout>
      <div className="space-y-6 pb-12">
        {/* Header / Nav */}
        <div className="flex items-center gap-4 mb-2">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon" className="shrink-0 rounded-full h-10 w-10">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight truncate">Tracker Detail</h1>
          <div className="ml-auto flex items-center gap-2">
            {getStatusBadge(tracker.status)}
          </div>
        </div>

        {/* Product Hero Card */}
        <Card className="overflow-hidden border-border/50 shadow-sm">
          <div className="flex flex-col md:flex-row">
            <div className="w-full md:w-1/3 lg:w-1/4 p-6 flex items-center justify-center bg-white border-b md:border-b-0 md:border-r border-border shrink-0">
              {tracker.imageUrl ? (
                <img src={tracker.imageUrl} alt={tracker.title} className="max-w-full max-h-64 object-contain mix-blend-multiply" />
              ) : (
                <div className="h-32 w-32 bg-muted rounded-full flex items-center justify-center">
                  <ShoppingBag className="h-12 w-12 text-muted-foreground/30" />
                </div>
              )}
            </div>
            
            <div className="p-6 flex flex-col flex-1">
              <div className="flex items-center gap-2 mb-3">
                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${
                  tracker.store === "amazon"
                    ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-900/20 dark:text-amber-500 dark:border-amber-900/30" 
                    : "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-500 dark:border-blue-900/30"
                }`}>
                  {tracker.store === "amazon" ? "Amazon" : "Flipkart"}
                </span>
                {tracker.nickname && (
                  <Badge variant="outline" className="text-xs text-muted-foreground bg-muted/30"><Tag className="mr-1 h-3 w-3" /> {tracker.nickname}</Badge>
                )}
              </div>
              
              <h2 className="text-xl md:text-2xl font-semibold leading-tight mb-4">{tracker.title}</h2>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-auto p-4 bg-muted/30 rounded-xl border border-border/50">
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Current Price</div>
                  <div className="text-xl font-bold">{formatPrice(tracker.currentPrice)}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                    Target Price
                    <button onClick={() => setIsEditing(true)} className="text-primary hover:text-primary/80 transition-colors">
                      <Pencil className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="text-xl font-bold text-primary">{formatPrice(tracker.targetPrice)}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Original Price</div>
                  <div className="text-lg font-semibold text-muted-foreground line-through">{formatPrice(tracker.originalPrice)}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Savings to Target</div>
                  <div className="text-lg font-semibold text-green-600 dark:text-green-500">
                    {formatPrice(Math.max(0, tracker.currentPrice - tracker.targetPrice))}
                  </div>
                </div>
              </div>
              
              <div className="flex flex-wrap gap-3 mt-6">
                <Button asChild size="lg" className="gap-2 sm:w-auto w-full">
                  <a href={tracker.productUrl} target="_blank" rel="noopener noreferrer">
                    Buy Product <ExternalLink className="h-4 w-4" />
                  </a>
                </Button>
                <Button 
                  variant="outline" 
                  size="lg" 
                  onClick={handleCheckNow}
                  disabled={checkTrackerNow.isPending}
                  className="gap-2 flex-1 sm:flex-none"
                >
                  <RefreshCw className={`h-4 w-4 ${checkTrackerNow.isPending ? 'animate-spin' : ''}`} />
                  Force Check Now
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Edit Target Form */}
        <AnimatePresence>
          {isEditing && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="p-4 md:p-6 flex flex-col md:flex-row gap-4 items-end">
                  <div className="space-y-2 flex-1 w-full">
                    <Label htmlFor="edit-target" className="text-foreground font-medium">New Target Price</Label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <span className="text-muted-foreground">₹</span>
                      </div>
                      <Input 
                        id="edit-target"
                        type="number"
                        value={editTargetPrice}
                        onChange={(e) => setEditTargetPrice(e.target.value)}
                        className="pl-7 bg-background"
                      />
                    </div>
                  </div>
                  <div className="space-y-2 flex-1 w-full">
                    <Label htmlFor="edit-nickname" className="text-foreground font-medium">Nickname (Optional)</Label>
                    <Input 
                      id="edit-nickname"
                      value={editNickname}
                      onChange={(e) => setEditNickname(e.target.value)}
                      placeholder="e.g. Birthday Gift"
                      className="bg-background"
                    />
                  </div>
                  <div className="flex gap-2 w-full md:w-auto pt-2 md:pt-0">
                    <Button onClick={handleSaveEdit} disabled={updateTracker.isPending} className="flex-1 md:flex-none">
                      {updateTracker.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
                      Save
                    </Button>
                    <Button variant="ghost" onClick={() => setIsEditing(false)} disabled={updateTracker.isPending}>
                      Cancel
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart Area */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingDown className="h-5 w-5 text-primary" />
                Price History
              </CardTitle>
            </CardHeader>
            <CardContent>
              {chartData.length > 1 ? (
                <div className="h-[300px] w-full mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsLineChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="opacity-10 dark:opacity-20" />
                      <XAxis 
                        dataKey="time" 
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 12, fill: 'currentColor' }}
                        className="text-muted-foreground opacity-70"
                        minTickGap={30}
                      />
                      <YAxis 
                        domain={['dataMin - 100', 'dataMax + 100']}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 12, fill: 'currentColor' }}
                        tickFormatter={(value) => `₹${value}`}
                        className="text-muted-foreground opacity-70"
                        width={60}
                      />
                      <RechartsTooltip 
                        contentStyle={{ borderRadius: '8px', border: '1px solid var(--border)', backgroundColor: 'hsl(var(--background))', color: 'hsl(var(--foreground))' }}
                        itemStyle={{ color: 'hsl(var(--primary))', fontWeight: 'bold' }}
                        formatter={(value: number) => [formatPrice(value), 'Price']}
                      />
                      <ReferenceLine y={tracker.targetPrice} stroke="hsl(var(--primary))" strokeDasharray="3 3" label={{ position: 'insideTopLeft', value: 'Target', fill: 'hsl(var(--primary))', fontSize: 12 }} />
                      <Line 
                        type="monotone" 
                        dataKey="price" 
                        stroke="currentColor" 
                        className="text-foreground"
                        strokeWidth={3}
                        dot={{ r: 4, fill: 'currentColor', strokeWidth: 0 }}
                        activeDot={{ r: 6, fill: 'hsl(var(--primary))', strokeWidth: 0 }}
                      />
                    </RechartsLineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-[300px] w-full flex flex-col items-center justify-center text-center bg-muted/20 rounded-lg border border-dashed border-border mt-4">
                  <History className="h-10 w-10 text-muted-foreground/30 mb-3" />
                  <p className="font-medium text-foreground">Not enough data yet</p>
                  <p className="text-sm text-muted-foreground max-w-sm mt-1">We need at least two price checks to show a chart. Check back in a few hours.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Details Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Tracker Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="flex justify-between items-center py-2 border-b border-border/50">
                  <span className="text-muted-foreground flex items-center gap-2"><Clock className="h-4 w-4" /> Last Checked</span>
                  <span className="font-medium">{tracker.lastCheckedAt ? relativeTime(tracker.lastCheckedAt) : "Never"}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border/50">
                  <span className="text-muted-foreground flex items-center gap-2"><Calendar className="h-4 w-4" /> Created On</span>
                  <span className="font-medium">{new Date(tracker.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border/50">
                  <span className="text-muted-foreground flex items-center gap-2"><History className="h-4 w-4" /> Data Points</span>
                  <span className="font-medium">{tracker.history?.length || 0}</span>
                </div>
                {tracker.triggeredAt && (
                  <div className="flex justify-between items-center py-2">
                    <span className="text-muted-foreground flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-amber-500" /> Last Triggered</span>
                    <span className="font-medium text-amber-600 dark:text-amber-500">{relativeTime(tracker.triggeredAt)}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-destructive/20 shadow-none">
              <CardHeader>
                <CardTitle className="text-base text-destructive">Danger Zone</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  variant="outline" 
                  className="w-full justify-start" 
                  onClick={handleToggleStatus}
                  disabled={updateTracker.isPending}
                >
                  {tracker.status === "paused" ? (
                    <><PlayCircle className="mr-2 h-4 w-4" /> Resume Tracking</>
                  ) : (
                    <><PauseCircle className="mr-2 h-4 w-4" /> Pause Tracking</>
                  )}
                </Button>
                <Button 
                  variant="destructive" 
                  className="w-full justify-start" 
                  onClick={() => setIsDeleteDialogOpen(true)}
                >
                  <Trash2 className="mr-2 h-4 w-4" /> Delete Tracker
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Tracker?</DialogTitle>
            <DialogDescription>
              Are you sure you want to stop tracking this product? This action cannot be undone and you will lose your price history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)} disabled={deleteTracker.isPending}>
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

// Additional icons used in this component
function AlertCircle(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
  );
}
