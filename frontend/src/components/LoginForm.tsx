'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { FormField, fieldControlClass } from '@/components/ui/FormField';
import { useLoginMutation } from '@/hooks/use-auth-mutations';
import { ClientApiError } from '@/lib/client-api';
import { type LoginFormValues, loginSchema } from '@/schemas/auth.schema';

export function LoginForm() {
  const loginMutation = useLoginMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  const serverError = loginMutation.error
    ? loginMutation.error instanceof ClientApiError
      ? loginMutation.error.message
      : 'Ocurrió un error al intentar iniciar sesión.'
    : null;

  const onSubmit = (values: LoginFormValues) => {
    loginMutation.reset();
    loginMutation.mutate(values);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {serverError && <Alert variant="error" message={serverError} />}

      <FormField
        id="username"
        label="Correo electrónico"
        error={errors.username?.message}
      >
        <input
          id="username"
          type="email"
          autoComplete="username"
          placeholder="admin@prueba.local"
          aria-invalid={Boolean(errors.username)}
          className={fieldControlClass}
          {...register('username')}
        />
      </FormField>

      <FormField
        id="password"
        label="Contraseña"
        error={errors.password?.message}
      >
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          aria-invalid={Boolean(errors.password)}
          className={fieldControlClass}
          {...register('password')}
        />
      </FormField>

      <Button
        type="submit"
        fullWidth
        disabled={loginMutation.isPending}
        className="py-2.5 font-semibold"
      >
        {loginMutation.isPending
          ? 'Verificando credenciales...'
          : 'Iniciar sesión'}
      </Button>
    </form>
  );
}
