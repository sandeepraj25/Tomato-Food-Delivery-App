import { UserRole } from '@prisma/client';
import { prisma } from '../src/config/database';
import { hashPassword } from '../src/modules/auth/auth.service';

async function seed() {
  const defaultPassword = await hashPassword('Tomato@123');

  // 1. Admin
  await prisma.user.upsert({
    where: { email: 'admin@tomato.demo' },
    update: {},
    create: {
      email: 'admin@tomato.demo',
      phone: '+919800011223',
      name: 'Priya Nair',
      passwordHash: defaultPassword,
      role: UserRole.ADMIN,
    },
  });

  // 2. Customer + Address
  const customerUser = await prisma.user.upsert({
    where: { email: 'aarav.sharma@example.com' },
    update: {},
    create: {
      email: 'aarav.sharma@example.com',
      phone: '+919876543210',
      name: 'Aarav Sharma',
      passwordHash: defaultPassword,
      role: UserRole.CUSTOMER,
    },
  });

  const customer = await prisma.customer.upsert({
    where: { userId: customerUser.id },
    update: {},
    create: { userId: customerUser.id },
  });

  const existingAddress = await prisma.address.findFirst({
    where: { customerId: customer.id },
  });

  if (!existingAddress) {
    await prisma.address.create({
      data: {
        customerId: customer.id,
        label: 'Home',
        recipientName: 'Aarav Sharma',
        phone: '+919876543210',
        street: '42 Connaught Place, Block B',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110001',
        lat: 28.6315,
        lng: 77.2167,
        isDefault: true,
      },
    });
  }

  // 3. Restaurant + Categories + Menu Items
  const restaurantUser = await prisma.user.upsert({
    where: { email: 'meera@spiceroutekitchen.in' },
    update: {},
    create: {
      email: 'meera@spiceroutekitchen.in',
      phone: '+919811122334',
      name: 'Meera Kapoor',
      passwordHash: defaultPassword,
      role: UserRole.RESTAURANT,
    },
  });

  const restaurant = await prisma.restaurant.upsert({
    where: { userId: restaurantUser.id },
    update: {},
    create: {
      userId: restaurantUser.id,
      name: 'Spice Route Kitchen',
      slug: 'spice-route-kitchen',
      description: 'Authentic North Indian & Mughlai delicacies',
      address: '14 Khan Market, New Delhi',
      city: 'New Delhi',
      lat: 28.6001,
      lng: 77.227,
      prepTimeMinutes: 20,
      deliveryFee: 30,
      minOrder: 149,
    },
  });

  const mainsCategory = await prisma.menuCategory.upsert({
    where: { restaurantId_slug: { restaurantId: restaurant.id, slug: 'mains' } },
    update: {},
    create: {
      restaurantId: restaurant.id,
      name: 'Mains',
      slug: 'mains',
      sortOrder: 1,
    },
  });

  const existingItems = await prisma.menuItem.count({ where: { restaurantId: restaurant.id } });
  if (existingItems === 0) {
    await prisma.menuItem.createMany({
      data: [
        {
          restaurantId: restaurant.id,
          categoryId: mainsCategory.id,
          name: 'Paneer Butter Masala',
          description: 'Rich tomato gravy with soft cottage cheese cubes',
          price: 280,
          isVeg: true,
          prepTimeMinutes: 15,
        },
        {
          restaurantId: restaurant.id,
          categoryId: mainsCategory.id,
          name: 'Butter Chicken',
          description: 'Classic tandoori chicken simmered in makhani gravy',
          price: 340,
          isVeg: false,
          prepTimeMinutes: 18,
        },
        {
          restaurantId: restaurant.id,
          categoryId: mainsCategory.id,
          name: 'Garlic Naan',
          description: 'Tandoor-baked flatbread with roasted garlic',
          price: 60,
          isVeg: true,
          prepTimeMinutes: 8,
        },
      ],
    });
  }

  // 4. Riders
  for (let i = 1; i <= 3; i++) {
    const riderUser = await prisma.user.upsert({
      where: { email: `rider${i}@tomato.demo` },
      update: {},
      create: {
        email: `rider${i}@tomato.demo`,
        phone: `+91992223344${i}`,
        name: `Vikram Rider ${i}`,
        passwordHash: defaultPassword,
        role: UserRole.RIDER,
      },
    });

    await prisma.rider.upsert({
      where: { userId: riderUser.id },
      update: {},
      create: {
        userId: riderUser.id,
        vehicleType: 'Bike',
        vehicleNumber: `DL01AB100${i}`,
        capacity: 2,
        isOnline: false,
      },
    });
  }

  console.log('Seed completed successfully.');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
