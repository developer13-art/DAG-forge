import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { desc, eq, and, sql } from "drizzle-orm";
import { 
  users,
  predictionMarkets,
  predictions,
  tasks,
  userTasks,
  achievements,
  userAchievements,
  rewards,
  type User, 
  type InsertUser, 
  type PredictionMarket, 
  type InsertPredictionMarket,
  type Prediction,
  type InsertPrediction,
  type Task,
  type InsertTask,
  type UserTask,
  type InsertUserTask,
  type Achievement,
  type InsertAchievement,
  type UserAchievement,
  type InsertUserAchievement,
  type Reward,
  type InsertReward
} from "@shared/schema";

const client = postgres(process.env.DATABASE_URL!);
const db = drizzle(client);

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User>;
  getLeaderboard(limit?: number): Promise<User[]>;
  
  // Prediction Market operations
  getPredictionMarkets(): Promise<PredictionMarket[]>;
  getPredictionMarket(id: string): Promise<PredictionMarket | undefined>;
  createPredictionMarket(market: InsertPredictionMarket): Promise<PredictionMarket>;
  updatePredictionMarket(id: string, updates: Partial<PredictionMarket>): Promise<PredictionMarket>;
  
  // Prediction operations
  getUserPredictions(userId: string): Promise<Prediction[]>;
  createPrediction(prediction: InsertPrediction): Promise<Prediction>;
  getPredictionsByMarket(marketId: string): Promise<Prediction[]>;
  
  // Task operations
  getTasks(): Promise<Task[]>;
  getTask(id: string): Promise<Task | undefined>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: string, updates: Partial<Task>): Promise<Task>;
  
  // User Task operations
  getUserTasks(userId: string): Promise<UserTask[]>;
  getUserTask(userId: string, taskId: string): Promise<UserTask | undefined>;
  createUserTask(userTask: InsertUserTask): Promise<UserTask>;
  updateUserTask(id: string, updates: Partial<UserTask>): Promise<UserTask>;
  
  // Achievement operations
  getAchievements(): Promise<Achievement[]>;
  getUserAchievements(userId: string): Promise<UserAchievement[]>;
  createUserAchievement(userAchievement: InsertUserAchievement): Promise<UserAchievement>;
  updateUserAchievement(id: string, updates: Partial<UserAchievement>): Promise<UserAchievement>;
  
  // Reward operations
  getUserRewards(userId: string): Promise<Reward[]>;
  createReward(reward: InsertReward): Promise<Reward>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0] || undefined;
  }

  async getUserById(id: string): Promise<User | undefined> {
    return this.getUser(id);
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0] || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0] || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User> {
    const result = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    if (!result[0]) throw new Error("User not found");
    return result[0];
  }

  async getLeaderboard(limit = 10): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.weeklyXp)).limit(limit);
  }

  // Prediction Market operations
  async getPredictionMarkets(): Promise<PredictionMarket[]> {
    return await db.select().from(predictionMarkets).orderBy(desc(predictionMarkets.createdAt));
  }

  async getPredictionMarket(id: string): Promise<PredictionMarket | undefined> {
    const result = await db.select().from(predictionMarkets).where(eq(predictionMarkets.id, id)).limit(1);
    return result[0] || undefined;
  }

  async createPredictionMarket(insertMarket: InsertPredictionMarket): Promise<PredictionMarket> {
    const result = await db.insert(predictionMarkets).values(insertMarket).returning();
    return result[0];
  }

  async updatePredictionMarket(id: string, updates: Partial<InsertPredictionMarket>): Promise<PredictionMarket> {
    const result = await db.update(predictionMarkets).set(updates).where(eq(predictionMarkets.id, id)).returning();
    if (!result[0]) throw new Error("Market not found");
    return result[0];
  }

  async deletePredictionMarket(id: string): Promise<void> {
    await db.delete(predictionMarkets).where(eq(predictionMarkets.id, id));
  }

  // Prediction operations
  async getUserPredictions(userId: string): Promise<Prediction[]> {
    return await db.select().from(predictions).where(eq(predictions.userId, userId));
  }

  async createPrediction(insertPrediction: InsertPrediction): Promise<Prediction> {
    const result = await db.insert(predictions).values(insertPrediction).returning();
    return result[0];
  }

  async getPredictionsByMarket(marketId: string): Promise<Prediction[]> {
    return await db.select().from(predictions).where(eq(predictions.marketId, marketId));
  }

  // Task operations
  async getTasks(): Promise<Task[]> {
    return await db.select().from(tasks).where(eq(tasks.isActive, true)).orderBy(desc(tasks.createdAt));
  }

  async getTask(id: string): Promise<Task | undefined> {
    const result = await db.select().from(tasks).where(eq(tasks.id, id)).limit(1);
    return result[0] || undefined;
  }

  async createTask(insertTask: InsertTask): Promise<Task> {
    const result = await db.insert(tasks).values(insertTask).returning();
    return result[0];
  }

  async updateTask(id: string, updates: Partial<InsertTask>): Promise<Task> {
    const result = await db.update(tasks).set(updates).where(eq(tasks.id, id)).returning();
    if (!result[0]) throw new Error("Task not found");
    return result[0];
  }

  async deleteTask(id: string): Promise<void> {
    await db.delete(tasks).where(eq(tasks.id, id));
  }

  // User Task operations
  async getUserTasks(userId: string): Promise<UserTask[]> {
    return await db.select().from(userTasks).where(eq(userTasks.userId, userId));
  }

  async getUserTask(userId: string, taskId: string): Promise<UserTask | undefined> {
    const result = await db.select().from(userTasks)
      .where(and(eq(userTasks.userId, userId), eq(userTasks.taskId, taskId)))
      .limit(1);
    return result[0] || undefined;
  }

  async createUserTask(insertUserTask: InsertUserTask): Promise<UserTask> {
    const result = await db.insert(userTasks).values(insertUserTask).returning();
    return result[0];
  }

  async updateUserTask(id: string, updates: Partial<InsertUserTask>): Promise<UserTask> {
    const result = await db.update(userTasks).set(updates).where(eq(userTasks.id, id)).returning();
    if (!result[0]) throw new Error("User task not found");
    return result[0];
  }

  // Achievement operations
  async getAchievements(): Promise<Achievement[]> {
    return await db.select().from(achievements).where(eq(achievements.isActive, true));
  }

  async createAchievement(insertAchievement: InsertAchievement): Promise<Achievement> {
    const result = await db.insert(achievements).values(insertAchievement).returning();
    return result[0];
  }

  async updateAchievement(id: string, updates: Partial<InsertAchievement>): Promise<Achievement> {
    const result = await db.update(achievements).set(updates).where(eq(achievements.id, id)).returning();
    if (!result[0]) throw new Error("Achievement not found");
    return result[0];
  }

  async deleteAchievement(id: string): Promise<void> {
    await db.delete(achievements).where(eq(achievements.id, id));
  }

  async getUserAchievements(userId: string): Promise<UserAchievement[]> {
    return await db.select().from(userAchievements).where(eq(userAchievements.userId, userId));
  }

  async createUserAchievement(insertUserAchievement: InsertUserAchievement): Promise<UserAchievement> {
    const result = await db.insert(userAchievements).values(insertUserAchievement).returning();
    return result[0];
  }

  async updateUserAchievement(id: string, updates: Partial<InsertUserAchievement>): Promise<UserAchievement> {
    const result = await db.update(userAchievements).set(updates).where(eq(userAchievements.id, id)).returning();
    if (!result[0]) throw new Error("User achievement not found");
    return result[0];
  }

  // Reward operations
  async getUserRewards(userId: string): Promise<Reward[]> {
    return await db.select().from(rewards).where(eq(rewards.userId, userId)).orderBy(desc(rewards.createdAt));
  }

  async createReward(insertReward: InsertReward): Promise<Reward> {
    const result = await db.insert(rewards).values(insertReward).returning();
    return result[0];
  }
}

export const storage = new DatabaseStorage();
