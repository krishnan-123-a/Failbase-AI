import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, ArrowRight, Plus, Users, Zap } from "lucide-react";

interface TeamWithStats {
  id: string;
  name: string;
  description: string | null;
  failureCount: number;
  openCount: number;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [teams, setTeams] = useState<TeamWithStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalFailures, setTotalFailures] = useState(0);
  const [recentFailures, setRecentFailures] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    loadDashboard();
  }, [user]);

  const loadDashboard = async () => {
    try {
      const myTeams = await api.getTeams();
      if (!myTeams.length) { setLoading(false); return; }

      const allFailures = (await Promise.all(
        myTeams.map((t: any) => api.getFailures(t._id || t.id).catch(() => []))
      )).flat();

      const teamsWithStats: TeamWithStats[] = myTeams.map((t: any) => {
        const tid = t._id || t.id;
        const tf = allFailures.filter((f: any) => f.team_id === tid);
        return { id: tid, name: t.name, description: t.description, failureCount: tf.length, openCount: tf.filter((f: any) => f.status === "open").length };
      });

      setTeams(teamsWithStats);
      setTotalFailures(allFailures.length);
      setRecentFailures(allFailures.slice(0, 5));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-48" />
      <div className="grid gap-4 md:grid-cols-3">{[1,2,3].map(i => <Skeleton key={i} className="h-32" />)}</div>
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Your failure knowledge overview</p>
        </div>
        <Link to="/teams/create"><Button><Plus className="h-4 w-4 mr-1.5" />New Team</Button></Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Teams</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{teams.length}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Failures</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{totalFailures}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Open Issues</CardTitle>
            <Zap className="h-4 w-4 text-severity-high" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold text-severity-high">{teams.reduce((a, t) => a + t.openCount, 0)}</div></CardContent>
        </Card>
      </div>

      {teams.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No teams yet</h3>
            <p className="text-muted-foreground text-center mb-4">Create a team or join one with an invite code to start logging failures.</p>
            <div className="flex gap-2">
              <Link to="/teams/create"><Button><Plus className="h-4 w-4 mr-1.5" />Create Team</Button></Link>
              <Link to="/teams/join"><Button variant="outline">Join Team</Button></Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {teams.map((team) => (
            <Link key={team.id} to={`/teams/${team.id}`}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{team.name}</CardTitle>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                  {team.description && <CardDescription>{team.description}</CardDescription>}
                </CardHeader>
                <CardContent>
                  <div className="flex gap-4 text-sm">
                    <span className="text-muted-foreground">{team.failureCount} failures</span>
                    {team.openCount > 0 && <Badge variant="destructive" className="text-xs">{team.openCount} open</Badge>}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {recentFailures.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Recent Failures</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentFailures.map((f) => (
                <Link key={f._id || f.id} to={`/teams/${f.team_id}/failures/${f._id || f.id}`}
                  className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className={`severity-badge-${f.severity.toLowerCase()}`}>{f.severity}</Badge>
                    <span className="font-medium text-sm">{f.title}</span>
                  </div>
                  <Badge variant="outline" className="text-xs">{f.category}</Badge>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
