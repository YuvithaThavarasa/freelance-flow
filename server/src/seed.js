// Creates a demo account with sample data
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Client from './models/Client.js';
import Project from './models/Project.js';
import Quotation from './models/Quotation.js';
import Invoice from './models/Invoice.js';
import AIGeneration from './models/AIGeneration.js';

const day = (n) => new Date(Date.now() + n * 86400000);

await connectDB();
const old = await User.findOne({ email: 'demo@gmail.com' });
if (old) {
  await Promise.all([Client, Project, Quotation, Invoice, AIGeneration].map((M) => M.deleteMany({ user: old._id })));
  await User.deleteOne({ _id: old._id });
}

const user = await User.create({
  name: 'Demo Freelancer',
  email: 'demo@gmail.com',
  password: 'Demo@1234',
  profession: 'Web Developer',
  businessName: 'Demo Web Studio',
  currency: 'USD',
});

const [c1, c2, c3] = await Client.create([
  { user: user._id, name: 'Nadeesha Perera', company: 'Trendy Threads', email: 'nadeesha@trendythreads.example', phone: '+94 77 123 4567', status: 'active' },
  { user: user._id, name: 'Arun Kumar', company: 'GreenLeaf Cafe', email: 'arun@greenleaf.example', status: 'active' },
  { user: user._id, name: 'Sarah Collins', company: 'Collins Consulting', email: 'sarah@collins.example', status: 'lead' },
]);

const [p1, p2] = await Project.create([
  {
    user: user._id, client: c1._id, title: 'Clothing e-commerce website', status: 'active', budget: 4500,
    startDate: day(-10), deadline: day(25),
    description: 'E-commerce website with product management, shopping cart and payment integration.',
    scope: ['Product catalogue', 'Shopping cart & checkout', 'Payment gateway integration', 'Admin dashboard'],
    deliverables: ['Responsive storefront', 'Admin panel', 'Deployment + handover'],
    milestones: [
      { title: 'Design approval', dueDate: day(-2), done: true },
      { title: 'Product management module', dueDate: day(6) },
      { title: 'Cart & checkout', dueDate: day(14) },
      { title: 'Payment integration & launch', dueDate: day(25) },
    ],
  },
  {
    user: user._id, client: c2._id, title: 'Cafe menu & branding refresh', status: 'active', budget: 900,
    deadline: day(9), milestones: [{ title: 'Logo concepts', dueDate: day(3) }],
  },
]);

await Quotation.create({
  user: user._id, client: c3._id, number: 'QT-0001', title: 'Consulting website', status: 'sent', validUntil: day(14),
  items: [{ description: '5-page website', quantity: 1, unitPrice: 1200 }, { description: 'SEO setup', quantity: 1, unitPrice: 300 }],
  taxRate: 0,
});

await Invoice.create([
  { user: user._id, client: c1._id, project: p1._id, number: 'INV-0001', title: 'Deposit (40%)', status: 'paid', paidAt: day(-8), issueDate: day(-10), dueDate: day(-3), items: [{ description: 'Project deposit', quantity: 1, unitPrice: 1800 }] },
  { user: user._id, client: c2._id, project: p2._id, number: 'INV-0002', title: 'Branding - phase 1', status: 'sent', issueDate: day(-5), dueDate: day(9), items: [{ description: 'Logo design', quantity: 1, unitPrice: 450 }] },
  { user: user._id, client: c1._id, number: 'INV-0003', title: 'Hosting setup', status: 'sent', issueDate: day(-30), dueDate: day(-5), items: [{ description: 'Hosting & domain setup', quantity: 1, unitPrice: 120 }] },
]);

await User.updateOne({ _id: user._id }, { 'counters.quotation': 1, 'counters.invoice': 3 });
console.log('Seeded. Login with  demo@gmail.com  /  Demo@1234');
await mongoose.disconnect();
