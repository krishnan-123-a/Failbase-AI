import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, CheckCircle2, Lightbulb, MessageSquare, Shield, Sparkles, Tag, ThumbsUp, XCircle } from "lucide-react";

export default function FailureDetail() {
  const { teamId, failureId } = useParams<{ teamId: string; failureId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [failure, setFailure] = useState<any>(null);
  const [reporter, setReporter] = useState<string>("");
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [guestName, setGuestName] = useState("");
  const [loading, setLoading] = useState(true);
  const [commentLoading, setCommentLoading] = useState(false);

  useEffect(() => {
    if (!failureId || !teamId) return;
    loadFailure();
  }, [failureId, teamId]);
  const loadFailure = async () => {
    try {
      const [f, c] = await Promise.all([
        api.getFailure(teamId!, failureId!),
        api.getComments(teamId!, failureId!),
      ]);
      setFailure(f);
      setComments(c);
      setReporter(f.reported_by_name || "Unknown");
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpvote = async () => {
    if (!failure || !user) return;
    const upvotes: string[] = failure.upvotes || [];
    const hasUpvoted = upvotes.includes(user.id);
    const newUpvotes = hasUpvoted ? upvotes.filter((id) => id !== user.id) : [...upvotes, user.id];
    const updated = await api.updateFailure(teamId!, failureId!, { upvotes: newUpvotes });
    setFailure({ ...failure, upvotes: updated.upvotes });
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setCommentLoading(true);
    try {
      const comment = await api.addComment(teamId!, failureId!, newComment.trim(), user ? undefined : guestName || "Anonymous");
      setComments((prev) => [...prev, comment]);
      setNewComment("");
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setCommentLoading(false);
    }
  };

  const toggleStatus = async () => {
    if (!failure) return;
    const newStatus = failure.status === "open" ? "resolved" : "open";
    const updated = await api.updateFailure(teamId!, failureId!, {
      status: newStatus,
      resolved_by: newStatus === "resolved" ? user?.id : null,
    });
    setFailure({ ...failure, status: updated.status });
    toast({ title: `Marked as ${newStatus}` });
  };

  if (loading) return (
    <div className="space-y-4 mx-auto max-w-3xl">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-96" />
    </div>
  );

  if (!failure) return <p className="text-muted-foreground">Failure not found.</p>;

  const upvoteCount = failure.upvotes?.length || 0;
  const hasUpvoted = failure.upvotes?.includes(user?.id);

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-in">
      <div>
        <Link to={`/teams/${teamId}`}>
          <Button variant="ghost" size="sm" className="mb-2"><ArrowLeft className="h-4 w-4 mr-1.5" />Back to team</Button>
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{failure.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge variant="outline" className={`severity-badge-${failure.severity.toLowerCase()}`}>{failure.severity}</Badge>
              <Badge variant="outline">{failure.category}</Badge>
              <Badge variant={failure.status === "open" ? "destructive" : "secondary"}>{failure.status}</Badge>
              <span className="text-xs text-muted-foreground">by {reporter} · {new Date(failure.created_at || failure.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button variant={hasUpvoted ? "default" : "outline"} size="sm" onClick={handleUpvote}>
              <ThumbsUp className="h-4 w-4 mr-1" />{upvoteCount}
            </Button>
            <Button variant="outline" size="sm" onClick={toggleStatus}>
              {failure.status === "open" ? <><CheckCircle2 className="h-4 w-4 mr-1" />Resolve</> : <><XCircle className="h-4 w-4 mr-1" />Reopen</>}
            </Button>
          </div>
        </div>
      </div>

      {failure.ai_summary && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader><CardTitle className="flex items-center gap-2 text-base"><Sparkles className="h-5 w-5 text-primary" />AI Analysis</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Summary</p>
              <p className="text-sm">{failure.ai_summary}</p>
            </div>
            {failure.ai_impact_score && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Impact Score</p>
                <div className="flex items-center gap-2">
                  <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden">
                    <div className="h-full rounded-full gradient-primary" style={{ width: `${failure.ai_impact_score * 10}%` }} />
                  </div>
                  <span className="text-sm font-bold">{failure.ai_impact_score}/10</span>
                </div>
              </div>
            )}
            {failure.ai_prevention_steps?.length > 0 && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-1"><Shield className="h-4 w-4" />Prevention Steps</p>
                <ul className="space-y-1">
                  {failure.ai_prevention_steps.map((step: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-sm"><CheckCircle2 className="h-4 w-4 text-success mt-0.5 shrink-0" />{step}</li>
                  ))}
                </ul>
              </div>
            )}
            {failure.ai_root_cause_class && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1 flex items-center gap-1"><Lightbulb className="h-4 w-4" />Root Cause Classification</p>
                <p className="text-sm">{failure.ai_root_cause_class}</p>
              </div>
            )}
            {failure.ai_tags?.length > 0 && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-1"><Tag className="h-4 w-4" />Tags</p>
                <div className="flex flex-wrap gap-1">
                  {failure.ai_tags.map((tag: string) => <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>)}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground mb-1">What broke?</p>
            <p className="text-sm whitespace-pre-wrap">{failure.what_broke}</p>
          </div>
          {failure.reproduction_steps && (
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Steps to Reproduce</p>
              <p className="text-sm whitespace-pre-wrap">{failure.reproduction_steps}</p>
            </div>
          )}
          {failure.error_logs && (
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Error Logs</p>
              <pre className="text-xs bg-muted p-3 rounded-lg overflow-x-auto whitespace-pre-wrap font-mono">{failure.error_logs}</pre>
            </div>
          )}
          {failure.screenshots?.length > 0 && (
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">Screenshots</p>
              <div className="flex flex-wrap gap-3">
                {failure.screenshots.map((src: string, i: number) => (
                  <a key={i} href={src} target="_blank" rel="noopener noreferrer">
                    <img src={src} alt={`screenshot-${i}`} className="h-32 rounded-lg border object-cover hover:opacity-80 transition-opacity cursor-zoom-in" />
                  </a>
                ))}
              </div>
            </div>
          )}
          {failure.root_cause && (
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Root Cause</p>
              <p className="text-sm whitespace-pre-wrap">{failure.root_cause}</p>
            </div>
          )}
          {failure.impact?.length > 0 && (
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Impact</p>
              <div className="flex flex-wrap gap-1">{failure.impact.map((i: string) => <Badge key={i} variant="outline">{i}</Badge>)}</div>
            </div>
          )}
          {failure.resolution_time && (
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Resolution Time</p>
              <Badge variant="secondary">{failure.resolution_time}</Badge>
            </div>
          )}
          {failure.fix_implemented && failure.fix_description && (
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Fix Applied</p>
              <p className="text-sm whitespace-pre-wrap">{failure.fix_description}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><MessageSquare className="h-5 w-5" />Comments ({comments.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {comments.map((c) => (
            <div key={c.id} className="flex gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-sm font-medium shrink-0">
                {(c.profiles?.display_name || "?")[0].toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{c.profiles?.display_name}</span>
                  <span className="text-xs text-muted-foreground">{new Date(c.created_at).toLocaleDateString()}</span>
                </div>
                <p className="text-sm mt-1">{c.content}</p>
              </div>
            </div>
          ))}
          <Separator />
          <form onSubmit={handleComment} className="space-y-2">
            {!user && (
              <input
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Your name (optional)"
                className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
              />
            )}
            <div className="flex gap-2">
              <Textarea value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder={user ? "Add a comment..." : "Add a comment as guest..."} rows={2} className="flex-1" />
              <Button type="submit" size="sm" disabled={commentLoading || !newComment.trim()}>Post</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
