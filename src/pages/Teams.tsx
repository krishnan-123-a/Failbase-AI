import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRight, Plus, Users } from "lucide-react";

export default function Teams() {
  const { user } = useAuth();
  const [teams, setTeams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    api.getTeams().then(setTeams).finally(() => setLoading(false));
  }, [user]);

  if (loading) return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-32" />
      {[1, 2].map((i) => <Skeleton key={i} className="h-24" />)}
    </div>
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Teams</h1>
        <div className="flex gap-2">
          <Link to="/teams/join"><Button variant="outline">Join Team</Button></Link>
          <Link to="/teams/create"><Button><Plus className="h-4 w-4 mr-1.5" />Create Team</Button></Link>
        </div>
      </div>
      {teams.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">You haven't joined any teams yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {teams.map((team) => (
            <Link key={team._id || team.id} to={`/teams/${team._id || team.id}`}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{team.name}</CardTitle>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <p className="text-xs text-muted-foreground capitalize">Role: {team.role}</p>
                </CardHeader>
                {team.description && (
                  <CardContent><p className="text-sm text-muted-foreground">{team.description}</p></CardContent>
                )}
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
