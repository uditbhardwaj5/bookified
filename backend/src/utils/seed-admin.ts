import User from '../models/user.model';
import { PLANS, getCurrentBillingPeriodStart } from '../config/constants';

export const ensureAdminUser = async (): Promise<void> => {
  try {
    const adminIdentifier = 'admin';
    const adminEmail = 'admin@bookified.com';

    let admin = await User.findOne({
      $or: [
        { email: adminEmail },
        { name: { $regex: new RegExp(`^${adminIdentifier}$`, 'i') } },
      ],
    }).select('+password');

    if (!admin) {
      admin = await User.create({
        name: 'admin',
        email: adminEmail,
        password: 'admin1234',
        role: 'admin',
        plan: PLANS.PRO,
        subscriptionStatus: 'active',
        billingPeriodStart: getCurrentBillingPeriodStart(),
      });
      console.log(`👑 Default admin user seeded successfully: Username "${admin.name}" (Email: "${admin.email}")`);
    } else {
      let modified = false;
      if (admin.role !== 'admin') {
        admin.role = 'admin';
        modified = true;
      }
      if (admin.plan !== PLANS.PRO) {
        admin.plan = PLANS.PRO;
        modified = true;
      }
      if (modified) {
        await admin.save();
        console.log(`👑 Existing admin user updated with role "admin"`);
      }
    }
  } catch (error) {
    console.error('Failed to seed admin user:', error);
  }
};
