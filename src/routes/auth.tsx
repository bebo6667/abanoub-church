import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, Church } from "lucide-react";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول وإنشاء حساب | خدمة قداس الجمعة" },
      { name: "description", content: "تسجيل الدخول أو إنشاء حساب جديد لخدمة قداس الجمعة." },
      { property: "og:title", content: "تسجيل الدخول | خدمة قداس الجمعة" },
      { property: "og:description", content: "الوصول لحسابك أو تسجيل عضو جديد في خدمة قداس الجمعة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { session, loading, passwordRecovery } = useAuth();
  const navigate = useNavigate();
  const [resetLinkRequested, setResetLinkRequested] = useState(false);
  const [authRouteReady, setAuthRouteReady] = useState(false);

  useEffect(() => {
    setResetLinkRequested(new URLSearchParams(window.location.search).get("reset") === "1");
    setAuthRouteReady(true);
  }, []);

  useEffect(() => {
    if (authRouteReady && !loading && session && !passwordRecovery && !resetLinkRequested) {
      navigate({ to: "/", replace: true });
    }
  }, [authRouteReady, loading, session, passwordRecovery, resetLinkRequested, navigate]);

  return (
    <div className="min-h-screen px-4 py-8 flex flex-col items-center justify-center">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-full gradient-sacred shadow-warm">
          <Church className="h-8 w-8 text-primary-foreground" />
        </div>
        <h1 className="text-2xl font-bold text-primary">خدمة قداس الجمعة</h1>
        <p className="text-sm text-muted-foreground mt-1">تنظيم خدمة الشمامسة</p>
      </div>

      <Card className="w-full max-w-md p-5 shadow-warm">
        {passwordRecovery || resetLinkRequested ? (
          <PasswordRecoveryForm />
        ) : (
          <Tabs defaultValue="login">
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="login">تسجيل الدخول</TabsTrigger>
              <TabsTrigger value="register">حساب جديد</TabsTrigger>
            </TabsList>
            <TabsContent value="login" className="mt-4">
              <LoginForm />
            </TabsContent>
            <TabsContent value="register" className="mt-4">
              <RegisterForm />
            </TabsContent>
          </Tabs>
        )}
      </Card>
    </div>
  );
}

function GoogleButton() {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      className="w-full"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const res = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
        if (res.error) {
          toast.error("تعذّر تسجيل الدخول بـ Google");
          setBusy(false);
        }
      }}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "تسجيل الدخول بـ Google"}
    </Button>
  );
}

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  async function sendPasswordReset() {
    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      toast.error("اكتب البريد الإلكتروني الأول عشان نبعث رابط الاستعادة.");
      return;
    }

    setResetBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: `${window.location.origin}/auth?reset=1`,
    });
    setResetBusy(false);
    if (error) toast.error("تعذّر إرسال رابط الاستعادة، حاول تاني بعد شوية.");
    else toast.success("لو البريد مسجل، هيوصلك رابط استعادة كلمة السر.");
  }

  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        setBusy(false);
        if (error) toast.error(error.message);
        else toast.success("مرحباً بعودتك");
      }}
    >
      <div>
        <Label htmlFor="login-email">البريد الإلكتروني</Label>
        <Input id="login-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="login-pass">كلمة السر</Label>
        <Input id="login-pass" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <Button type="button" variant="link" className="h-auto p-0 text-sm" disabled={resetBusy} onClick={sendPasswordReset}>
        {resetBusy ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : null}
        نسيت كلمة السر؟
      </Button>
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "دخول"}
      </Button>
      <div className="relative my-3">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t" /></div>
        <span className="relative bg-card px-2 text-xs text-muted-foreground mx-auto block w-fit">أو</span>
      </div>
      <GoogleButton />
    </form>
  );
}

function PasswordRecoveryForm() {
  const { loading, session } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);

  if (loading) {
    return <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  if (!session) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-sm text-muted-foreground">رابط الاستعادة غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا من شاشة تسجيل الدخول.</p>
        <Button type="button" variant="outline" className="w-full" onClick={() => navigate({ to: "/auth", replace: true })}>
          الرجوع لتسجيل الدخول
        </Button>
      </div>
    );
  }

  return (
    <form
      className="space-y-3"
      onSubmit={async (event) => {
        event.preventDefault();
        if (password !== confirmation) {
          toast.error("كلمتا السر مش متطابقتين.");
          return;
        }
        setBusy(true);
        const { error } = await supabase.auth.updateUser({ password });
        setBusy(false);
        if (error) toast.error("تعذّر تحديث كلمة السر. اطلب رابط استعادة جديدًا.");
        else {
          toast.success("تم تغيير كلمة السر بنجاح.");
          navigate({ to: "/", replace: true });
        }
      }}
    >
      <h2 className="text-lg font-bold">تعيين كلمة سر جديدة</h2>
      <Field label="كلمة السر الجديدة" required>
        <Input type="password" minLength={6} required value={password} onChange={(event) => setPassword(event.target.value)} />
      </Field>
      <Field label="تأكيد كلمة السر" required>
        <Input type="password" minLength={6} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
      </Field>
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "حفظ كلمة السر الجديدة"}
      </Button>
    </form>
  );
}

function RegisterForm() {
  const [form, setForm] = useState({
    full_name: "",
    age: "",
    whatsapp: "",
    phone: "",
    address: "",
    church_name: "",
    spiritual_father: "",
    email: "",
    password: "",
    requested_role: "deacon",
  });
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (form.full_name.trim().split(/\s+/).length < 4) {
          toast.error("الاسم يجب أن يكون رباعياً");
          return;
        }
        setBusy(true);
        const { error } = await supabase.auth.signUp({
          email: form.email,
          password: form.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: form.full_name,
              age: form.age,
              whatsapp: form.whatsapp,
              phone: form.phone,
              address: form.address,
              church_name: form.church_name,
              spiritual_father: form.spiritual_father,
              requested_role: form.requested_role,
            },
          },
        });
        setBusy(false);
        if (error) toast.error(error.message);
        else toast.success("تم إنشاء الحساب — بانتظار موافقة الخادم");
      }}
    >
      <Field label="الاسم الرباعي" required>
        <Input value={form.full_name} onChange={(e) => set("full_name", e.target.value)} placeholder="الاسم الأول الأب الجد العائلة" required />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="العمر">
          <Input type="number" min={1} value={form.age} onChange={(e) => set("age", e.target.value)} />
        </Field>
        <Field label="الدور المطلوب">
          <Select value={form.requested_role} onValueChange={(v) => set("requested_role", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="deacon">شماس</SelectItem>
              <SelectItem value="servant">خادم</SelectItem>
              <SelectItem value="guardian">ولي أمر (عائلة)</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field label="رقم واتساب" required>
        <Input value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="+20..." required />
      </Field>
      <Field label="رقم هاتف إضافي (اختياري)">
        <Input value={form.phone} onChange={(e) => set("phone", e.target.value)} />
      </Field>
      <Field label="العنوان">
        <Input value={form.address} onChange={(e) => set("address", e.target.value)} />
      </Field>
      <Field label="اسم الكنيسة">
        <Input value={form.church_name} onChange={(e) => set("church_name", e.target.value)} />
      </Field>
      <Field label="اسم أب الاعتراف">
        <Input value={form.spiritual_father} onChange={(e) => set("spiritual_father", e.target.value)} />
      </Field>
      <Field label="البريد الإلكتروني" required>
        <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required />
      </Field>
      <Field label="كلمة السر" required>
        <Input type="password" minLength={6} value={form.password} onChange={(e) => set("password", e.target.value)} required />
      </Field>
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "إنشاء حساب"}
      </Button>
      <div className="relative my-3">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t" /></div>
        <span className="relative bg-card px-2 text-xs text-muted-foreground mx-auto block w-fit">أو</span>
      </div>
      <GoogleButton />
      <p className="text-xs text-muted-foreground text-center">
        بعد التسجيل بـ Google يجب إكمال بيانات الملف الشخصي
      </p>
    </form>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <Label className="mb-1 block">{label}{required && <span className="text-destructive"> *</span>}</Label>
      {children}
    </div>
  );
}
