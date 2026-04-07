import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Sparkles, ImageIcon } from "lucide-react";

const CATEGORIES = ["API", "Database", "Frontend", "Deployment", "Infra", "Third-party"];
const SEVERITIES = ["Critical", "High", "Medium", "Low"];
const IMPACTS = ["Prod down", "Data loss", "Perf degradation", "User complaint"];
const RESOLUTION_TIMES = ["<1h", "1-4h", "1day", "1week", "1month"];

export default function CreateFailure() {
  const { teamId } = useParams<{ teamId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("API");
  const [severity, setSeverity] = useState("Medium");
  const [whatBroke, setWhatBroke] = useState("");
  const [reproductionSteps, setReproductionSteps] = useState("");
  const [errorLogs, setErrorLogs] = useState("");
  const [rootCause, setRootCause] = useState("");
  const [fixImplemented, setFixImplemented] = useState(false);
  const [fixDescription, setFixDescription] = useState("");
  const [resolutionTime, setResolutionTime] = useState("");
  const [selectedImpacts, setSelectedImpacts] = useState<string[]>([]);
  const [screenshots, setScreenshots] = useState<string[]>([]);

  const toggleImpact = (impact: string) =>
    setSelectedImpacts((prev) => prev.includes(impact) ? prev.filter((i) => i !== impact) : [...prev, impact]);

  const handleScreenshots = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => setScreenshots((prev) => [...prev, reader.result as string]);
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !teamId) return;
    setLoading(true);
    try {
      const failure = await api.createFailure(teamId, {
        title, category, severity,
        what_broke: whatBroke,
        reproduction_steps: reproductionSteps || null,
        error_logs: errorLogs || null,
        root_cause: rootCause || null,
        fix_implemented: fixImplemented,
        fix_description: fixDescription || null,
        resolution_time: resolutionTime || null,
        impact: selectedImpacts.length > 0 ? selectedImpacts : [],
        status: fixImplemented ? "resolved" : "open",
        screenshots,
      });

      toast({ title: "Failure logged!", description: "Running AI analysis..." });

      const failureId = failure._id || failure.id;
      try {
        await api.analyzeFailure(teamId, failureId, { title, category, severity, whatBroke, reproductionSteps, errorLogs, rootCause, impact: selectedImpacts });
        toast({ title: "AI analysis complete!", description: "Insights added to your failure report." });
      } catch {
        // AI analysis skipped silently
      }

      navigate(`/teams/${teamId}/failures/${failureId}`);
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl animate-fade-in">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">Log a Failure <Sparkles className="h-5 w-5 text-primary" /></CardTitle>
          <CardDescription>AI will auto-generate prevention steps, tags, and an impact score</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder='e.g. "Redis pool exhaustion during peak traffic"' required maxLength={200} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Category *</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Severity *</Label>
                <Select value={severity} onValueChange={setSeverity}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{SEVERITIES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="whatBroke">What broke? *</Label>
              <Textarea id="whatBroke" value={whatBroke} onChange={(e) => setWhatBroke(e.target.value)} placeholder="Describe what went wrong..." required rows={4} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reproSteps">Steps to Reproduce</Label>
              <Textarea id="reproSteps" value={reproductionSteps} onChange={(e) => setReproductionSteps(e.target.value)} placeholder="1. Do this&#10;2. Then this" rows={3} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="errorLogs">Error Logs</Label>
              <Textarea id="errorLogs" value={errorLogs} onChange={(e) => setErrorLogs(e.target.value)} placeholder="Paste relevant error logs..." rows={4} className="font-mono text-xs" />
            </div>

            {/* Screenshots */}
            <div className="space-y-2">
              <Label>Screenshots / Error Images</Label>
              <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed p-3 hover:bg-muted/50 transition-colors">
                <ImageIcon className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Click to upload screenshots</span>
                <input type="file" accept="image/*" multiple className="hidden" onChange={handleScreenshots} />
              </label>
              {screenshots.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {screenshots.map((src, i) => (
                    <div key={i} className="relative group">
                      <img src={src} alt={`screenshot-${i}`} className="h-20 w-28 object-cover rounded-md border" />
                      <button type="button" onClick={() => setScreenshots((p) => p.filter((_, idx) => idx !== i))}
                        className="absolute top-1 right-1 hidden group-hover:flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-white text-xs">✕</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label>Impact</Label>
              <div className="flex flex-wrap gap-2">
                {IMPACTS.map((impact) => (
                  <Badge key={impact} variant={selectedImpacts.includes(impact) ? "default" : "outline"} className="cursor-pointer" onClick={() => toggleImpact(impact)}>{impact}</Badge>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Resolution Time</Label>
              <Select value={resolutionTime} onValueChange={setResolutionTime}>
                <SelectTrigger><SelectValue placeholder="How long to fix?" /></SelectTrigger>
                <SelectContent>{RESOLUTION_TIMES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="rootCause">Root Cause Analysis</Label>
              <Textarea id="rootCause" value={rootCause} onChange={(e) => setRootCause(e.target.value)} placeholder="What was the underlying cause?" rows={3} />
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Checkbox id="fixImpl" checked={fixImplemented} onCheckedChange={(v) => setFixImplemented(v === true)} />
                <Label htmlFor="fixImpl">Fix has been implemented</Label>
              </div>
              {fixImplemented && (
                <Textarea value={fixDescription} onChange={(e) => setFixDescription(e.target.value)} placeholder="Describe the fix..." rows={3} />
              )}
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <Sparkles className="mr-2 h-4 w-4" />
              Log Failure & Run AI Analysis
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
