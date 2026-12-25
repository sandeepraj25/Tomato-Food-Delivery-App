'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, Lock, Store, Bike, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Card, CardContent, CardHeader, CardTitle, CardDescription, Input } from '@/components/ui';
import { useAuthStore, useCustomerStore } from '@/stores';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const demoLogin = useAuthStore((state) => state.demoLogin);
  const switchPreviewRole = useAuthStore((state) => state.switchPreviewRole);
  const profile = useCustomerStore((state) => state.profile);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    await new Promise((r) => setTimeout(r, 350));
    demoLogin({
      userId: profile.id,
      name: profile.name,
      email: values.email,
      phone: profile.phone,
      role: 'customer',
    });
    toast.success(`Welcome back, ${profile.name.split(' ')[0]}! (Demo session)`);
    router.push('/');
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14">
      <Card>
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-tomato-500 text-lg font-black text-white shadow-sm">
            T
          </div>
          <CardTitle className="text-2xl">Log in to Tomato</CardTitle>
          <CardDescription>
            Demo login only — no real authentication or passwords are sent.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Email address"
              type="email"
              placeholder="you@example.com"
              leftIcon={<Mail className="h-4 w-4" />}
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Password"
              type="password"
              placeholder="Enter password"
              leftIcon={<Lock className="h-4 w-4" />}
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" fullWidth size="lg" isLoading={isSubmitting}>
              Log in (Demo)
            </Button>
          </form>

          <Button
            variant="outline"
            fullWidth
            size="sm"
            onClick={() => {
              setValue('email', profile.email);
              setValue('password', 'demo1234');
            }}
          >
            Fill Demo Customer Credentials
          </Button>

          <div className="border-t border-gray-100 pt-4">
            <p className="mb-2.5 text-center text-xs font-semibold uppercase tracking-wider text-gray-400">
              Preview Other Portals
            </p>
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  switchPreviewRole('restaurant');
                  router.push('/restaurant/dashboard');
                }}
              >
                <Store className="h-3.5 w-3.5" />
                Partner
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  switchPreviewRole('rider');
                  router.push('/rider/dashboard');
                }}
              >
                <Bike className="h-3.5 w-3.5" />
                Rider
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  switchPreviewRole('admin');
                  router.push('/admin/dashboard');
                }}
              >
                <Shield className="h-3.5 w-3.5" />
                Admin
              </Button>
            </div>
          </div>

          <p className="text-center text-sm text-gray-600">
            New to Tomato?{' '}
            <Link href="/signup" className="font-semibold text-tomato-600 hover:underline">
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
