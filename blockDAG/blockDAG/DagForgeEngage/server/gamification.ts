import { storage } from "./storage";
import type { User, Achievement, UserAchievement, Prediction } from "@shared/schema";

// WebSocket broadcasting function type (will be injected)
type WebSocketBroadcaster = {
  broadcastToUser: (userId: string, message: any) => void;
  broadcastToRoom: (room: string, message: any) => void;
};

let wsInstance: WebSocketBroadcaster | null = null;

export function setWebSocketBroadcaster(broadcaster: WebSocketBroadcaster) {
  wsInstance = broadcaster;
}

export interface GameificationService {
  checkAndAwardAchievements(userId: string, eventType?: AchievementEventType): Promise<UserAchievement[]>;
  updateTaskProgress(userId: string, taskId: string, action: string): Promise<boolean>;
  updateUserStreak(userId: string): Promise<User>;
  calculateUserLevel(xp: number): number;
  resetWeeklyProgress(): Promise<void>;
  checkUserStats(userId: string): Promise<UserStats>;
}

export type AchievementEventType = 
  | 'wallet_connected' 
  | 'first_prediction' 
  | 'prediction_made'
  | 'daily_login'
  | 'market_created'
  | 'task_completed'
  | 'referral_made'
  | 'contract_deployed';

export interface UserStats {
  totalPredictions: number;
  totalVolume: number;
  accurateRate: number;
  totalReferrals: number;
  marketsCreated: number;
  contractsDeployed: number;
  dailyStreak: number;
  totalRewards: number;
  leaderboardRank?: number;
}

export class GameificationManager implements GameificationService {
  
  /**
   * Calculates user level based on XP using a progressive scale
   */
  calculateUserLevel(xp: number): number {
    // Progressive XP requirements: Level 1 = 0 XP, Level 2 = 100 XP, Level 3 = 300 XP, etc.
    // Formula: level = floor(sqrt(xp/50)) + 1, with minimum level 1
    if (xp <= 0) return 1;
    
    let level = 1;
    let xpRequired = 0;
    
    // Each level requires progressively more XP
    while (xpRequired <= xp) {
      level++;
      xpRequired += (level - 1) * 100; // 100, 200, 300, 400, etc.
    }
    
    return Math.max(1, level - 1);
  }

  /**
   * Checks user stats and calculates various metrics for achievements
   */
  async checkUserStats(userId: string): Promise<UserStats> {
    const user = await storage.getUser(userId);
    if (!user) throw new Error("User not found");

    const predictions = await storage.getUserPredictions(userId);
    const totalPredictions = predictions.length;
    const totalVolume = predictions.reduce((sum, p) => sum + parseFloat(p.amount), 0);
    
    // Calculate accuracy rate from resolved predictions
    const resolvedPredictions = predictions.filter(p => p.status !== 'active');
    const accuratePredictions = resolvedPredictions.filter(p => p.status === 'won');
    const accurateRate = resolvedPredictions.length > 0 
      ? (accuratePredictions.length / resolvedPredictions.length) * 100 
      : 0;

    // Get leaderboard position
    const leaderboard = await storage.getLeaderboard(100);
    const leaderboardRank = leaderboard.findIndex(u => u.id === userId) + 1;

    return {
      totalPredictions,
      totalVolume,
      accurateRate,
      totalReferrals: 0, // TODO: Implement referral tracking
      marketsCreated: 0, // TODO: Track created markets
      contractsDeployed: 0, // TODO: Track deployed contracts
      dailyStreak: user.streakDays,
      totalRewards: 0, // TODO: Calculate from rewards table
      leaderboardRank: leaderboardRank > 0 ? leaderboardRank : undefined
    };
  }

  /**
   * Checks all achievements for a user and awards new ones
   */
  async checkAndAwardAchievements(userId: string, eventType?: AchievementEventType): Promise<UserAchievement[]> {
    const achievements = await storage.getAchievements();
    const userAchievements = await storage.getUserAchievements(userId);
    const userStats = await this.checkUserStats(userId);
    const user = await storage.getUser(userId);
    
    if (!user) throw new Error("User not found");

    const awardedAchievements: UserAchievement[] = [];
    
    for (const achievement of achievements) {
      // Skip if user already has this achievement
      const existingAchievement = userAchievements.find(ua => ua.achievementId === achievement.id);
      if (existingAchievement?.isCompleted) continue;

      // Check if achievement requirements are met
      const requirementMet = this.checkAchievementRequirement(achievement, userStats, user, eventType);
      
      if (requirementMet) {
        let userAchievement: UserAchievement;
        
        if (existingAchievement) {
          // Update existing achievement to completed
          userAchievement = await storage.updateUserAchievement(existingAchievement.id, {
            progress: achievement.requirement?.progress || 1,
            maxProgress: achievement.requirement?.progress || 1,
            isCompleted: true,
            completedAt: new Date()
          });
        } else {
          // Create new user achievement
          userAchievement = await storage.createUserAchievement({
            userId,
            achievementId: achievement.id,
            progress: achievement.requirement?.progress || 1,
            maxProgress: achievement.requirement?.progress || 1,
            isCompleted: true,
            completedAt: new Date()
          });
        }

        // Award XP and BDAG rewards
        await this.awardAchievementRewards(userId, achievement);
        awardedAchievements.push(userAchievement);
        
        // Broadcast achievement unlock notification
        if (wsInstance) {
          wsInstance.broadcastToUser(userId, {
            type: 'achievement_unlocked',
            data: {
              achievement: {
                id: achievement.id,
                name: achievement.name,
                description: achievement.description,
                icon: achievement.icon,
                xpReward: achievement.xpReward,
                bdagReward: achievement.bdagReward
              },
              userAchievement
            }
          });
          
          // Broadcast to achievements room for real-time updates
          wsInstance.broadcastToRoom('achievements', {
            type: 'user_achievement_update',
            data: { userId, achievementId: achievement.id }
          });
        }
      }
    }

    return awardedAchievements;
  }

  /**
   * Checks if a specific achievement requirement is met
   */
  private checkAchievementRequirement(
    achievement: Achievement, 
    userStats: UserStats, 
    user: User,
    eventType?: AchievementEventType
  ): boolean {
    const req = achievement.requirement as any;
    if (!req) return false;

    // Wallet connection achievement
    if (req.walletConnected && user.walletAddress && eventType === 'wallet_connected') {
      return true;
    }

    // Prediction-based achievements
    if (req.predictions && userStats.totalPredictions >= req.predictions) {
      return true;
    }

    // Accuracy-based achievements
    if (req.accuracy && req.predictions) {
      return userStats.accurateRate >= req.accuracy && userStats.totalPredictions >= req.predictions;
    }

    // Single bet amount achievement
    if (req.singleBet && eventType === 'prediction_made') {
      // This would need to be passed from the prediction creation
      // For now, we'll check it during prediction events
      return true;
    }

    // Daily streak achievement
    if (req.dailyStreak && userStats.dailyStreak >= req.dailyStreak) {
      return true;
    }

    // Trading volume achievement
    if (req.totalVolume && userStats.totalVolume >= req.totalVolume) {
      return true;
    }

    // Role-based achievement
    if (req.role && user.role === req.role) {
      return true;
    }

    // Leaderboard rank achievement
    if (req.leaderboardRank && userStats.leaderboardRank === req.leaderboardRank) {
      return true;
    }

    // Referral achievement
    if (req.referrals && userStats.totalReferrals >= req.referrals) {
      return true;
    }

    // Market creation achievement
    if (req.marketParticipants && userStats.marketsCreated > 0) {
      return true; // Simplified for now
    }

    // Smart contract achievement
    if (req.smartContracts && userStats.contractsDeployed >= req.smartContracts) {
      return true;
    }

    return false;
  }

  /**
   * Awards XP and BDAG rewards for completing an achievement
   */
  private async awardAchievementRewards(userId: string, achievement: Achievement): Promise<void> {
    const user = await storage.getUser(userId);
    if (!user) return;

    // Create reward record
    await storage.createReward({
      userId,
      type: "achievement",
      source: achievement.id,
      xpAmount: achievement.xpReward,
      bdagAmount: achievement.bdagReward,
      description: `Achievement unlocked: ${achievement.name}`
    });

    // Update user stats
    const newXp = user.xp + achievement.xpReward;
    const newBdagBalance = (parseFloat(user.bdagBalance) + parseFloat(achievement.bdagReward)).toString();
    const newLevel = this.calculateUserLevel(newXp);
    const leveledUp = newLevel > user.level;

    const updatedUser = await storage.updateUser(userId, {
      xp: newXp,
      weeklyXp: user.weeklyXp + achievement.xpReward,
      bdagBalance: newBdagBalance,
      level: newLevel
    });
    
    // Broadcast user stats update
    if (wsInstance) {
      wsInstance.broadcastToUser(userId, {
        type: 'user_stats_update',
        data: {
          id: updatedUser.id,
          xp: updatedUser.xp,
          weeklyXp: updatedUser.weeklyXp,
          bdagBalance: updatedUser.bdagBalance,
          level: updatedUser.level,
          leveledUp: leveledUp
        }
      });
      
      // Special notification for level up
      if (leveledUp) {
        wsInstance.broadcastToUser(userId, {
          type: 'level_up',
          data: {
            newLevel: newLevel,
            oldLevel: user.level,
            xp: newXp
          }
        });
      }
    }
  }

  /**
   * Updates task progress and completes task if all requirements are met
   */
  async updateTaskProgress(userId: string, taskId: string, action: string): Promise<boolean> {
    const task = await storage.getTask(taskId);
    const userTask = await storage.getUserTask(userId, taskId);
    
    if (!task || !userTask) return false;
    if (userTask.status === 'completed') return true;

    const requirements = task.requirements as string[];
    if (!requirements) return false;

    // Check if this action fulfills any requirements
    const matchingRequirements = requirements.filter(req => 
      this.doesActionFulfillRequirement(action, req)
    );

    if (matchingRequirements.length === 0) return false;

    // Update progress
    const newProgress = Math.min(userTask.progress + matchingRequirements.length, userTask.maxProgress);
    const isCompleted = newProgress >= userTask.maxProgress;

    await storage.updateUserTask(userTask.id, {
      progress: newProgress,
      status: isCompleted ? "completed" : "in_progress",
      completedAt: isCompleted ? new Date() : null
    });

    // Award rewards if completed
    if (isCompleted) {
      await this.awardTaskRewards(userId, task);
      
      // Broadcast task completion notification
      if (wsInstance) {
        wsInstance.broadcastToUser(userId, {
          type: 'task_completed',
          data: {
            task: {
              id: task.id,
              title: task.title,
              description: task.description,
              xpReward: task.xpReward,
              bdagReward: task.bdagReward,
              category: task.category
            },
            userTask: {
              id: userTask.id,
              progress: newProgress,
              maxProgress: userTask.maxProgress,
              status: 'completed'
            }
          }
        });
      }
    } else {
      // Broadcast progress update
      if (wsInstance) {
        wsInstance.broadcastToUser(userId, {
          type: 'task_progress_update',
          data: {
            taskId: task.id,
            progress: newProgress,
            maxProgress: userTask.maxProgress
          }
        });
      }
    }

    return isCompleted;
  }

  /**
   * Checks if an action fulfills a task requirement
   */
  private doesActionFulfillRequirement(action: string, requirement: string): boolean {
    const actionLower = action.toLowerCase();
    const reqLower = requirement.toLowerCase();

    // Map common actions to requirements
    const actionMap: { [key: string]: string[] } = {
      'wallet_connected': ['connect wallet', 'verify connection'],
      'prediction_made': ['place prediction', 'minimum 10 bdag bet'],
      'daily_login': ['visit platform'],
      'market_participated': ['different markets', 'active predictions'],
      'contract_deployed': ['deploy contract', 'verify on explorer'],
      'referral_made': ['successful referrals'],
      'market_created': ['create market']
    };

    const mappedRequirements = actionMap[actionLower] || [];
    return mappedRequirements.some(mapped => reqLower.includes(mapped));
  }

  /**
   * Awards XP and BDAG rewards for completing a task
   */
  private async awardTaskRewards(userId: string, task: any): Promise<void> {
    const user = await storage.getUser(userId);
    if (!user) return;

    // Create reward record
    await storage.createReward({
      userId,
      type: "task_completion",
      source: task.id,
      xpAmount: task.xpReward,
      bdagAmount: task.bdagReward,
      description: `Task completed: ${task.title}`
    });

    // Update user stats
    const newXp = user.xp + task.xpReward;
    const newBdagBalance = (parseFloat(user.bdagBalance) + parseFloat(task.bdagReward)).toString();
    const newLevel = this.calculateUserLevel(newXp);
    const leveledUp = newLevel > user.level;

    const updatedUser = await storage.updateUser(userId, {
      xp: newXp,
      weeklyXp: user.weeklyXp + task.xpReward,
      bdagBalance: newBdagBalance,
      level: newLevel
    });
    
    // Broadcast user stats update
    if (wsInstance) {
      wsInstance.broadcastToUser(userId, {
        type: 'user_stats_update',
        data: {
          id: updatedUser.id,
          xp: updatedUser.xp,
          weeklyXp: updatedUser.weeklyXp,
          bdagBalance: updatedUser.bdagBalance,
          level: updatedUser.level,
          leveledUp: leveledUp
        }
      });
      
      // Special notification for level up
      if (leveledUp) {
        wsInstance.broadcastToUser(userId, {
          type: 'level_up',
          data: {
            newLevel: newLevel,
            oldLevel: user.level,
            xp: newXp
          }
        });
      }
    }
  }

  /**
   * Updates user streak based on daily login
   */
  async updateUserStreak(userId: string): Promise<User> {
    const user = await storage.getUser(userId);
    if (!user) throw new Error("User not found");

    const now = new Date();
    const lastActive = user.lastActive ? new Date(user.lastActive) : null;
    
    let newStreakDays = user.streakDays;
    
    if (lastActive) {
      const timeDiff = now.getTime() - lastActive.getTime();
      const daysDiff = Math.floor(timeDiff / (1000 * 3600 * 24));
      
      if (daysDiff === 1) {
        // Consecutive day - increment streak
        newStreakDays += 1;
      } else if (daysDiff > 1) {
        // Streak broken - reset to 1
        newStreakDays = 1;
      }
      // Same day login doesn't change streak
    } else {
      // First time login
      newStreakDays = 1;
    }

    // Award daily bonus XP
    const dailyXp = Math.min(newStreakDays * 5, 50); // 5 XP per streak day, max 50
    const updatedUser = await storage.updateUser(userId, {
      streakDays: newStreakDays,
      weeklyXp: user.weeklyXp + dailyXp,
      xp: user.xp + dailyXp,
      lastActive: now
    });

    // Check for streak achievements
    await this.checkAndAwardAchievements(userId, 'daily_login');

    return updatedUser;
  }

  /**
   * Resets weekly progress for all users (would be called by a cron job)
   */
  async resetWeeklyProgress(): Promise<void> {
    // This would be implemented to reset weeklyXp for all users
    // and update global rankings
    console.log("Weekly progress reset - to be implemented");
  }
}

export const gamificationManager = new GameificationManager();