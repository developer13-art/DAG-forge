import React, { useState } from 'react';
import { useAuth } from '@/lib/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Plus, Trash2, Edit } from 'lucide-react';
import { format } from 'date-fns';

export default function AdminPanel() {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  // Market creation state
  const [marketForm, setMarketForm] = useState({
    title: '',
    description: '',
    category: '',
    endDate: new Date()
  });

  // Task creation state
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    category: '',
    difficulty: 'easy',
    xpReward: 0,
    bdagReward: '0',
    requirements: '',
    isDaily: false,
    isWeekly: false,
    maxCompletions: null as number | null
  });

  // Achievement creation state
  const [achievementForm, setAchievementForm] = useState({
    name: '',
    description: '',
    icon: '',
    category: '',
    requirement: '',
    xpReward: 0,
    bdagReward: '0'
  });

  // Only show to admin users
  if (!user || user.role !== 'admin') {
    return null;
  }

  const createMarket = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/markets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(marketForm)
      });

      if (response.ok) {
        toast({
          title: "Market Created",
          description: "Prediction market created successfully"
        });
        setMarketForm({
          title: '',
          description: '',
          category: '',
          endDate: new Date()
        });
      } else {
        const error = await response.json();
        toast({
          title: "Error",
          description: error.message || "Failed to create market",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Network error occurred",
        variant: "destructive"
      });
    }
    setLoading(false);
  };

  const createTask = async () => {
    setLoading(true);
    try {
      const taskData = {
        ...taskForm,
        requirements: taskForm.requirements.split(',').map(r => r.trim()).filter(r => r)
      };
      
      const response = await fetch('/api/admin/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(taskData)
      });

      if (response.ok) {
        toast({
          title: "Task Created",
          description: "User task created successfully"
        });
        setTaskForm({
          title: '',
          description: '',
          category: '',
          difficulty: 'easy',
          xpReward: 0,
          bdagReward: '0',
          requirements: '',
          isDaily: false,
          isWeekly: false,
          maxCompletions: null
        });
      } else {
        const error = await response.json();
        toast({
          title: "Error",
          description: error.message || "Failed to create task",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Network error occurred",
        variant: "destructive"
      });
    }
    setLoading(false);
  };

  const createAchievement = async () => {
    setLoading(true);
    try {
      const achievementData = {
        ...achievementForm,
        requirement: JSON.parse(achievementForm.requirement || '{}')
      };
      
      const response = await fetch('/api/admin/achievements', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(achievementData)
      });

      if (response.ok) {
        toast({
          title: "Achievement Created",
          description: "User achievement created successfully"
        });
        setAchievementForm({
          name: '',
          description: '',
          icon: '',
          category: '',
          requirement: '',
          xpReward: 0,
          bdagReward: '0'
        });
      } else {
        const error = await response.json();
        toast({
          title: "Error",
          description: error.message || "Failed to create achievement",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Network error occurred",
        variant: "destructive"
      });
    }
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Admin Panel</h1>
          <p className="text-muted-foreground">Create and manage platform content</p>
        </div>
        <Badge variant="secondary" className="bg-red-100 text-red-800">
          👑 Administrator
        </Badge>
      </div>

      <Tabs defaultValue="markets" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="markets">Prediction Markets</TabsTrigger>
          <TabsTrigger value="tasks">User Tasks</TabsTrigger>
          <TabsTrigger value="achievements">Achievements</TabsTrigger>
        </TabsList>

        {/* Market Creation Tab */}
        <TabsContent value="markets">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Create Prediction Market
              </CardTitle>
              <CardDescription>
                Create new prediction markets for users to participate in
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="market-title">Title</Label>
                  <Input
                    id="market-title"
                    value={marketForm.title}
                    onChange={(e) => setMarketForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Will BlockDAG reach $1 by year end?"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="market-category">Category</Label>
                  <Select 
                    value={marketForm.category} 
                    onValueChange={(value) => setMarketForm(prev => ({ ...prev, category: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cryptocurrency">Cryptocurrency</SelectItem>
                      <SelectItem value="technology">Technology</SelectItem>
                      <SelectItem value="business">Business</SelectItem>
                      <SelectItem value="finance">Finance</SelectItem>
                      <SelectItem value="sports">Sports</SelectItem>
                      <SelectItem value="politics">Politics</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="market-description">Description</Label>
                <Textarea
                  id="market-description"
                  value={marketForm.description}
                  onChange={(e) => setMarketForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Detailed description of the prediction market..."
                  className="min-h-[100px]"
                />
              </div>

              <div className="space-y-2">
                <Label>End Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full justify-start text-left font-normal">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {format(marketForm.endDate, "PPP")}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={marketForm.endDate}
                      onSelect={(date) => date && setMarketForm(prev => ({ ...prev, endDate: date }))}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <Button 
                onClick={createMarket} 
                disabled={loading || !marketForm.title || !marketForm.category}
                className="w-full"
              >
                {loading ? "Creating..." : "Create Market"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Task Creation Tab */}
        <TabsContent value="tasks">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Create User Task
              </CardTitle>
              <CardDescription>
                Create tasks for users to complete and earn rewards
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="task-title">Title</Label>
                  <Input
                    id="task-title"
                    value={taskForm.title}
                    onChange={(e) => setTaskForm(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Connect Your Wallet"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="task-category">Category</Label>
                  <Select 
                    value={taskForm.category} 
                    onValueChange={(value) => setTaskForm(prev => ({ ...prev, category: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="onboarding">Onboarding</SelectItem>
                      <SelectItem value="trading">Trading</SelectItem>
                      <SelectItem value="engagement">Engagement</SelectItem>
                      <SelectItem value="community">Community</SelectItem>
                      <SelectItem value="development">Development</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="task-description">Description</Label>
                <Textarea
                  id="task-description"
                  value={taskForm.description}
                  onChange={(e) => setTaskForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Detailed task description..."
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="task-difficulty">Difficulty</Label>
                  <Select 
                    value={taskForm.difficulty} 
                    onValueChange={(value) => setTaskForm(prev => ({ ...prev, difficulty: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="easy">Easy</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="hard">Hard</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="task-xp">XP Reward</Label>
                  <Input
                    id="task-xp"
                    type="number"
                    value={taskForm.xpReward}
                    onChange={(e) => setTaskForm(prev => ({ ...prev, xpReward: parseInt(e.target.value) || 0 }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="task-bdag">BDAG Reward</Label>
                  <Input
                    id="task-bdag"
                    value={taskForm.bdagReward}
                    onChange={(e) => setTaskForm(prev => ({ ...prev, bdagReward: e.target.value }))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="task-requirements">Requirements (comma-separated)</Label>
                <Input
                  id="task-requirements"
                  value={taskForm.requirements}
                  onChange={(e) => setTaskForm(prev => ({ ...prev, requirements: e.target.value }))}
                  placeholder="Connect wallet, Complete profile"
                />
              </div>

              <Button 
                onClick={createTask} 
                disabled={loading || !taskForm.title || !taskForm.category}
                className="w-full"
              >
                {loading ? "Creating..." : "Create Task"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Achievement Creation Tab */}
        <TabsContent value="achievements">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Create Achievement
              </CardTitle>
              <CardDescription>
                Create achievements for users to unlock and earn
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="achievement-name">Name</Label>
                  <Input
                    id="achievement-name"
                    value={achievementForm.name}
                    onChange={(e) => setAchievementForm(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="First Prediction"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="achievement-icon">Icon (emoji)</Label>
                  <Input
                    id="achievement-icon"
                    value={achievementForm.icon}
                    onChange={(e) => setAchievementForm(prev => ({ ...prev, icon: e.target.value }))}
                    placeholder="🎯"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="achievement-description">Description</Label>
                <Textarea
                  id="achievement-description"
                  value={achievementForm.description}
                  onChange={(e) => setAchievementForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Made your first prediction on the platform"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="achievement-category">Category</Label>
                  <Select 
                    value={achievementForm.category} 
                    onValueChange={(value) => setAchievementForm(prev => ({ ...prev, category: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="onboarding">Onboarding</SelectItem>
                      <SelectItem value="trading">Trading</SelectItem>
                      <SelectItem value="engagement">Engagement</SelectItem>
                      <SelectItem value="community">Community</SelectItem>
                      <SelectItem value="milestone">Milestone</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="achievement-xp">XP Reward</Label>
                  <Input
                    id="achievement-xp"
                    type="number"
                    value={achievementForm.xpReward}
                    onChange={(e) => setAchievementForm(prev => ({ ...prev, xpReward: parseInt(e.target.value) || 0 }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="achievement-bdag">BDAG Reward</Label>
                  <Input
                    id="achievement-bdag"
                    value={achievementForm.bdagReward}
                    onChange={(e) => setAchievementForm(prev => ({ ...prev, bdagReward: e.target.value }))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="achievement-requirement">Requirement (JSON)</Label>
                <Textarea
                  id="achievement-requirement"
                  value={achievementForm.requirement}
                  onChange={(e) => setAchievementForm(prev => ({ ...prev, requirement: e.target.value }))}
                  placeholder='{"action": "first_prediction"}'
                />
              </div>

              <Button 
                onClick={createAchievement} 
                disabled={loading || !achievementForm.name || !achievementForm.category}
                className="w-full"
              >
                {loading ? "Creating..." : "Create Achievement"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}