import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, BarChart3, ClipboardCopy, Plus, Search, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import TeamAnalytics from "@/components/TeamAnalytics";

export default function TeamDetail() {
  const { teamId } = useParams<{ teamId: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [team, setTeam] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [failures, setFailures] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");

  useEffect(() => {
    if (!teamId) return;
    Promise.all([
      api.getTeam(teamId),
      api.getTeamMembers(teamId),
      api.getFailures(teamId),
    ]).then(([t, m, f]) => {
      setTeam(t);
      setMembers(m);
      setFailures(f);
    }).catch(console.error).finally(() => setLoading(false));
  }, [teamId]);

  // check if current user is a member
  const isMember = user && members.some((m) => String(m.user_id) === String(user.id));

  const filteredFailures = failures.filter((f) => {
    const matchesSearch = !searchQuery ||
      f.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (f.ai_summary && f.ai_summary.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = categoryFilter === "all" || f.category === categoryFilter;
    const matchesSeverity = severityFilter === "all" || f.severity === severityFilter;
    return matchesSearch && matchesCategory && matchesSeverity;
  });

  if (loading) return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64" />
    </div>
  );

  if (!team) return <p className="text-muted-foreground">Team not found.</p>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{team.name}</h1>
          {team.description && <p className="text-muted-foreground">{team.description}</p>}
        </div>
        {isMember && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => {
              navigator.clipboard.writeText(team.invite_code);
              toast({ title: "Copied!", description: `Invite code: ${team.invite_code}` });
            }}>
              <ClipboardCopy className="h-4 w-4 mr-1.5" />{team.invite_code}
            </Button>
            <Link to={`/teams/${teamId}/failures/new`}>
              <Button><Plus className="h-4 w-4 mr-1.5" />Log Failure</Button>
            </Link>
          </div>
        )}
      </div>

      <Tabs defaultValue="failures">
        <TabsList>
          <TabsTrigger value="failures"><AlertTriangle className="h-4 w-4 mr-1.5" />Failures ({failures.length})</TabsTrigger>
          <TabsTrigger value="analytics"><BarChart3 className="h-4 w-4 mr-1.5" />Analytics</TabsTrigger>
          <TabsTrigger value="members"><Users className="h-4 w-4 mr-1.5" />Members ({members.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="failures" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search failures..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[150px]"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {["API", "Database", "Frontend", "Deployment", "Infra", "Third-party"].map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder="Severity" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severity</SelectItem>
                {["Critical", "High", "Medium", "Low"].map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {filteredFailures.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12">
                <AlertTriangle className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  {failures.length === 0 ? "No failures logged yet." : "No failures match your filters."}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {filteredFailures.map((f) => (
                <Link key={f._id || f.id} to={`/teams/${teamId}/failures/${f._id || f.id}`}>
                  <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                    <CardContent className="flex items-center justify-between p-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <Badge variant="outline" className={`severity-badge-${f.severity.toLowerCase()} shrink-0`}>{f.severity}</Badge>
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{f.title}</p>
                          {f.ai_summary && <p className="text-xs text-muted-foreground truncate">{f.ai_summary}</p>}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-4">
                        <Badge variant="outline" className="text-xs">{f.category}</Badge>
                        <Badge variant={f.status === "open" ? "destructive" : "secondary"} className="text-xs">{f.status}</Badge>
                        {f.ai_impact_score && <span className="text-xs text-muted-foreground">Impact: {f.ai_impact_score}/10</span>}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="analytics">
          <TeamAnalytics failures={failures} />
        </TabsContent>

        <TabsContent value="members">
          <div className="space-y-2">
            {members.map((m) => (
              <Card key={m.id}>
                <CardContent className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary font-medium">
                      {(m.profiles?.display_name || "?")[0].toUpperCase()}
                    </div>
                    <p className="font-medium text-sm">{m.profiles?.display_name || "Unknown"}</p>
                  </div>
                  <Badge variant="outline" className="capitalize">{m.role}</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
