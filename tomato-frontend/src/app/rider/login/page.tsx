'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Bike, Phone, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from '@/components/ui';
import { useAuthStore } from '@/stores';

const riderLoginSchema = z.object({
  phone: z.string().min(10, 'Enter a valid mobile number.'),
  pin: z.string().min(4, 'Enter your 4-digit demo PIN.'),
});

type Values = z.infer<typeof riderLoginSchema>;

export default function RiderLoginPage() {
  const router = useRouter();
  const switchPreviewRole = useAuthStore((state) => state.switchPreviewRole);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(riderLoginSchema),
  });

  const onSubmit = () => {
    switchPreviewRole('rider');
    toast.success('Signed in to Rider App (demo session).');
    router.push('/rider/dashboard');
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12">
      <Card>
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-tomato-500 text-white shadow-sm">
            <Bike className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl">Tomato Rider Login</CardTitle>
          <CardDescription>Demo delivery partner sign-in — no real auth required.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Registered Mobile"
              placeholder="+91 99222 33445"
              leftIcon={<Phone className="h-4 w-4" />}
              error={errors.phone?.message}
              {...register('phone')}
            />
            <Input
              label="4-Digit PIN"
              type="password"
              placeholder="••••"
              leftIcon={<Lock className="h-4 w-4" />}
              error={errors.pin?.message}
              {...register('pin')}
            />
            <Button type="submit" fullWidth size="lg">
              Sign In to Duty
            </Button>
          </form>

          <Button
            variant="outline"
            fullWidth
            size="sm"
            onClick={() => {
              setValue('phone', '+91 99222 33445');
              setValue('pin', '1234');
            }}
          >
            Fill Demo Rider Credentials
          </Button>

          <p className="text-center text-xs text-gray-500">
            <Link href="/" className="font-semibold text-tomato-600 hover:underline">
              ← Back to Customer App
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
