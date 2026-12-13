
import type { Request, Response } from 'express';
import { DashboardModel } from '../models/dashboardModel';

export class DashboardController {
  static async getDashboard(req: Request, res: Response) {
    try {
      const data = await DashboardModel.getDashboardData();

      return res.status(200).json({
        success: true,
        message: 'Dashboard data retrieved successfully',
        data,
      });
    } catch (error) {
      console.error('Dashboard error:', error);

      return res.status(500).json({
        success: false,
        message: 'Failed to retrieve dashboard data',
      });
    }
  }
}
