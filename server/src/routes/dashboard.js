import { Router } from 'express';
import Client from '../models/Client.js';
import Project from '../models/Project.js';
import Invoice from '../models/Invoice.js';
import Quotation from '../models/Quotation.js';
import { protect } from '../middleware/auth.js';
import { asyncHandler } from '../utils/helpers.js';
import { refreshOverdue } from './documents.js';

const router = Router();
router.use(protect);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const user = req.user._id;
    await refreshOverdue(user);
    const now = new Date();
    const in30 = new Date(now.getTime() + 30 * 86400000);
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [clients, activeProjects, projectsByStatus, invoiceTotals, quotationsOpen, revenueRows, projectsDue, recentInvoices] =
      await Promise.all([
        Client.countDocuments({ user }),
        Project.countDocuments({ user, status: 'active' }),
        Project.aggregate([{ $match: { user } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
        Invoice.aggregate([
          { $match: { user } },
          { $group: { _id: '$status', total: { $sum: '$total' }, count: { $sum: 1 } } },
        ]),
        Quotation.countDocuments({ user, status: { $in: ['draft', 'sent'] } }),
        Invoice.aggregate([
          { $match: { user, status: 'paid', paidAt: { $gte: sixMonthsAgo } } },
          { $group: { _id: { y: { $year: '$paidAt' }, m: { $month: '$paidAt' } }, total: { $sum: '$total' } } },
        ]),
        Project.find({
          user,
          status: { $in: ['proposal', 'active', 'on-hold'] },
          deadline: { $ne: null, $lte: in30 },
        })
          .populate('client', 'name')
          .sort({ deadline: 1 })
          .limit(8),
        Invoice.find({ user }).populate('client', 'name').sort({ createdAt: -1 }).limit(5),
      ]);

    const sum = (status) => invoiceTotals.find((t) => t._id === status)?.total || 0;
    const count = (status) => invoiceTotals.find((t) => t._id === status)?.count || 0;

    // Last 6 months revenue series (fill gaps with 0)
    const revenueByMonth = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const row = revenueRows.find((r) => r._id.y === d.getFullYear() && r._id.m === d.getMonth() + 1);
      revenueByMonth.push({
        label: d.toLocaleString('en-US', { month: 'short' }),
        total: row?.total || 0,
      });
    }

    // Upcoming milestone deadlines across active projects
    const milestones = await Project.aggregate([
      { $match: { user, status: { $in: ['active', 'proposal'] } } },
      { $unwind: '$milestones' },
      { $match: { 'milestones.done': false, 'milestones.dueDate': { $ne: null, $lte: in30 } } },
      { $sort: { 'milestones.dueDate': 1 } },
      { $limit: 8 },
      { $project: { projectId: '$_id', projectTitle: '$title', title: '$milestones.title', dueDate: '$milestones.dueDate' } },
    ]);

    res.json({
      counts: { clients, activeProjects, openQuotations: quotationsOpen, overdueInvoices: count('overdue') },
      money: {
        paid: sum('paid'),
        outstanding: sum('sent') + sum('overdue'),
        overdue: sum('overdue'),
        draft: sum('draft'),
      },
      projectsByStatus: projectsByStatus.map((p) => ({ status: p._id, count: p.count })),
      revenueByMonth,
      upcomingDeadlines: [
        ...projectsDue.map((p) => ({
          type: 'project', id: p._id, title: p.title, sub: p.client?.name || '', date: p.deadline, overdue: p.deadline < now,
        })),
        ...milestones.map((m) => ({
          type: 'milestone', id: m.projectId, title: m.title, sub: m.projectTitle, date: m.dueDate, overdue: m.dueDate < now,
        })),
      ]
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(0, 10),
      recentInvoices,
    });
  })
);

export default router;
