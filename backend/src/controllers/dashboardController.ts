
import type { Request, Response } from 'express';
import { DashboardModel } from '../models/dashboardModel';

export class DashboardController {
  static async getDashboard(req: Request, res: Response) {
    try {
      const financialYear =
        typeof req.query.financial_year === 'string'
          ? req.query.financial_year
          : undefined;

      // FINANCIAL YEAR VALIDATION
      const financialYearMatch = financialYear
        ? /^(\d{4})-(\d{2})$/.exec(financialYear)
        : null;

      if (
        financialYear &&
        financialYear !== 'ALL' &&
        (
          !financialYearMatch ||
          Number(financialYearMatch[2]) !==
            (Number(financialYearMatch[1]) + 1) % 100
        )
      ) {
        return res.status(400).json({
          success: false,
          message: 'Invalid financial year',
        });
      }

      // GET DASHBOARD DATA
      const data = await DashboardModel.getDashboardData(financialYear);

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
