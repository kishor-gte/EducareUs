'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Edit2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { ApiClientError } from '@/lib/api-client';
import { adminService } from '@/services/admin.service';
import type {
  AdminStudentDetail,
  StudentLookups,
} from './student-types';

interface Props {
  student: AdminStudentDetail;
  lookups?: StudentLookups;
  editOpen: boolean;
  onEditOpenChange: (open: boolean) => void;
  onUpdated: () => Promise<void>;
}

function fmtDate(val: string | null | undefined, dateOnly = false): string {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  return dateOnly ? d.toLocaleDateString() : d.toLocaleString();
}

export function StudentOverviewTab({
  student,
  lookups,
  editOpen,
  onEditOpenChange,
  onUpdated,
}: Props) {
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState(student.profile?.fullName ?? '');
  const [email, setEmail] = useState(student.email ?? '');
  const [mobileNumber, setMobileNumber] = useState(student.mobileNumber ?? '');
  const [accountStatus, setAccountStatus] = useState<string>(
    student.accountStatus,
  );
  const [mobileVerified, setMobileVerified] = useState(student.mobileVerified);
  const [emailVerified, setEmailVerified] = useState(student.emailVerified);
  const [suspensionReason, setSuspensionReason] = useState(
    student.suspensionReason ?? '',
  );
  const [dateOfBirth, setDateOfBirth] = useState(
    student.profile?.dateOfBirth
      ? student.profile.dateOfBirth.slice(0, 10)
      : '',
  );
  const [gender, setGender] = useState(student.profile?.gender ?? '');
  const [preferredLanguage, setPreferredLanguage] = useState(
    student.profile?.preferredLanguage ?? 'en',
  );
  const [countryId, setCountryId] = useState(
    student.studentProfile?.country?.id ?? '',
  );
  const [stateId, setStateId] = useState(
    student.studentProfile?.state?.id ?? '',
  );
  const [districtId, setDistrictId] = useState(
    student.studentProfile?.district?.id ?? '',
  );
  const [cityId, setCityId] = useState(student.studentProfile?.city?.id ?? '');
  const [domicileStateId, setDomicileStateId] = useState(
    student.studentProfile?.domicileState?.id ?? '',
  );
  const [postalCode, setPostalCode] = useState(
    student.studentProfile?.postalCode ?? '',
  );
  const [currentEducationLevelId, setCurrentEducationLevelId] = useState(
    student.studentProfile?.currentEducationLevel?.id ?? '',
  );
  const [highestQualificationId, setHighestQualificationId] = useState(
    student.studentProfile?.highestQualification?.id ?? '',
  );
  const [currentStreamId, setCurrentStreamId] = useState(
    student.studentProfile?.currentStream?.id ?? '',
  );

  const openEditWithLatest = () => {
    setFullName(student.profile?.fullName ?? '');
    setEmail(student.email ?? '');
    setMobileNumber(student.mobileNumber ?? '');
    setAccountStatus(student.accountStatus);
    setMobileVerified(student.mobileVerified);
    setEmailVerified(student.emailVerified);
    setSuspensionReason(student.suspensionReason ?? '');
    setDateOfBirth(
      student.profile?.dateOfBirth
        ? student.profile.dateOfBirth.slice(0, 10)
        : '',
    );
    setGender(student.profile?.gender ?? '');
    setPreferredLanguage(student.profile?.preferredLanguage ?? 'en');
    setCountryId(student.studentProfile?.country?.id ?? '');
    setStateId(student.studentProfile?.state?.id ?? '');
    setDistrictId(student.studentProfile?.district?.id ?? '');
    setCityId(student.studentProfile?.city?.id ?? '');
    setDomicileStateId(student.studentProfile?.domicileState?.id ?? '');
    setPostalCode(student.studentProfile?.postalCode ?? '');
    setCurrentEducationLevelId(
      student.studentProfile?.currentEducationLevel?.id ?? '',
    );
    setHighestQualificationId(
      student.studentProfile?.highestQualification?.id ?? '',
    );
    setCurrentStreamId(student.studentProfile?.currentStream?.id ?? '');
    onEditOpenChange(true);
  };

  const locationQuery = useQuery({
    queryKey: ['admin-student-locations', stateId, districtId],
    queryFn: () =>
      adminService.getStudentLocationLookups({
        stateId: stateId || undefined,
        districtId: districtId || undefined,
      }),
    enabled: editOpen && Boolean(stateId || districtId),
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminService.updateStudent(student.userId, {
        fullName: fullName.trim() || undefined,
        email: email.trim() || null,
        mobileNumber: mobileNumber.trim() || null,
        accountStatus,
        mobileVerified,
        emailVerified,
        suspensionReason: suspensionReason.trim() || null,
        dateOfBirth: dateOfBirth || null,
        gender: gender.trim() || null,
        preferredLanguage: preferredLanguage.trim() || null,
        countryId: countryId || null,
        stateId: stateId || null,
        districtId: districtId || null,
        cityId: cityId || null,
        domicileStateId: domicileStateId || null,
        postalCode: postalCode.trim() || null,
        currentEducationLevelId: currentEducationLevelId || null,
        highestQualificationId: highestQualificationId || null,
        currentStreamId: currentStreamId || null,
      });
      toast.success('Student account & profile updated.');
      onEditOpenChange(false);
      await onUpdated();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Failed to update student.',
      );
    } finally {
      setSaving(false);
    }
  };

  const sp = student.studentProfile;

  return (
    <div className="space-y-4">
      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Card className="p-3.5">
          <p className="text-[11px] text-[var(--color-text-secondary)]">
            Education Records
          </p>
          <p className="text-lg font-semibold text-[var(--color-text)] mt-0.5">
            {student.summaryCounts.educationRecords}
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-[var(--color-text-secondary)]">
            Examination Records
          </p>
          <p className="text-lg font-semibold text-[var(--color-text)] mt-0.5">
            {student.summaryCounts.examinationRecords}
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-[var(--color-text-secondary)]">
            Active / Total Sessions
          </p>
          <p className="text-lg font-semibold text-[var(--color-text)] mt-0.5">
            {student.summaryCounts.activeSessions} /{' '}
            {student.summaryCounts.totalSessions}
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-[var(--color-text-secondary)]">
            Preferences
          </p>
          <p className="text-sm font-semibold text-[var(--color-text)] mt-1">
            {student.summaryCounts.hasPreferences ? 'Configured' : 'Not Set'}
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-[var(--color-text-secondary)]">
            Consents
          </p>
          <p className="text-lg font-semibold text-[var(--color-text)] mt-0.5">
            {student.summaryCounts.consentsCount}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Account & Verification */}
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--color-text)]">
              Account & Verification
            </h3>
            <Button
              variant="outline"
              size="sm"
              onClick={openEditWithLatest}
            >
              <Edit2 className="h-3.5 w-3.5 mr-1" />
              Edit
            </Button>
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
            <div>
              <dt className="text-[var(--color-text-secondary)]">User ID</dt>
              <dd className="font-mono text-[11px] text-[var(--color-text)] break-all">
                {student.userId}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                Account Status
              </dt>
              <dd className="font-medium text-[var(--color-text)]">
                {student.accountStatus}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">Email</dt>
              <dd className="text-[var(--color-text)]">
                {student.email ?? '—'}{' '}
                <Badge variant={student.emailVerified ? 'success' : 'warning'}>
                  {student.emailVerified ? 'Verified' : 'Unverified'}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">Mobile</dt>
              <dd className="text-[var(--color-text)]">
                {student.mobileNumber ?? '—'}{' '}
                <Badge variant={student.mobileVerified ? 'success' : 'warning'}>
                  {student.mobileVerified ? 'Verified' : 'Unverified'}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">Last Login</dt>
              <dd className="text-[var(--color-text)]">
                {fmtDate(student.lastLoginAt)}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">Registered</dt>
              <dd className="text-[var(--color-text)]">
                {fmtDate(student.registeredAt)}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                MFA Enabled
              </dt>
              <dd className="text-[var(--color-text)]">
                {student.mfaEnabled ? 'Yes' : 'No'}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                Password Changed
              </dt>
              <dd className="text-[var(--color-text)]">
                {fmtDate(student.passwordChangedAt)}
              </dd>
            </div>
            {student.suspendedAt && (
              <div className="col-span-2 bg-amber-50 border border-amber-200 rounded p-2">
                <dt className="text-amber-800 font-medium">
                  Suspended at {fmtDate(student.suspendedAt)}
                </dt>
                <dd className="text-amber-700 mt-0.5">
                  Reason: {student.suspensionReason ?? '—'}
                </dd>
              </div>
            )}
          </dl>
        </Card>

        {/* Personal & Demographic */}
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[var(--color-text)]">
            Personal & Demographic Details
          </h3>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
            <div>
              <dt className="text-[var(--color-text-secondary)]">Full Name</dt>
              <dd className="font-medium text-[var(--color-text)]">
                {student.profile?.fullName ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                Date of Birth
              </dt>
              <dd className="text-[var(--color-text)]">
                {fmtDate(student.profile?.dateOfBirth, true)}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">Gender</dt>
              <dd className="text-[var(--color-text)]">
                {student.profile?.gender ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                Preferred Language
              </dt>
              <dd className="text-[var(--color-text)]">
                {student.profile?.preferredLanguage ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                Current Education Level
              </dt>
              <dd className="text-[var(--color-text)]">
                {sp?.currentEducationLevel?.name ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                Highest Qualification
              </dt>
              <dd className="text-[var(--color-text)]">
                {sp?.highestQualification?.name ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                Current Stream
              </dt>
              <dd className="text-[var(--color-text)]">
                {sp?.currentStream?.name ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                Profile Last Updated
              </dt>
              <dd className="text-[var(--color-text)]">
                {fmtDate(sp?.lastProfileUpdatedAt)}
              </dd>
            </div>
          </dl>
        </Card>

        {/* Location & Domicile */}
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[var(--color-text)]">
            Location & Domicile
          </h3>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
            <div>
              <dt className="text-[var(--color-text-secondary)]">Country</dt>
              <dd className="text-[var(--color-text)]">
                {sp?.country?.name ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                Residential State
              </dt>
              <dd className="text-[var(--color-text)]">
                {sp?.state?.name ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">District</dt>
              <dd className="text-[var(--color-text)]">
                {sp?.district?.name ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">City</dt>
              <dd className="text-[var(--color-text)]">
                {sp?.city?.name ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                Sub-District / Town / Village
              </dt>
              <dd className="text-[var(--color-text)]">
                {[sp?.subDistrict?.name, sp?.town?.name, sp?.village?.name]
                  .filter(Boolean)
                  .join(' / ') || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                Domicile State
              </dt>
              <dd className="text-[var(--color-text)]">
                {sp?.domicileState?.name ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-text-secondary)]">
                Postal Code
              </dt>
              <dd className="text-[var(--color-text)]">
                {sp?.postalCode ?? sp?.postalArea?.pincode ?? '—'}
              </dd>
            </div>
          </dl>
        </Card>

        {/* Profile Completion Breakdown */}
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--color-text)]">
              Profile Completion
            </h3>
            <Badge variant="primary">
              {sp?.completionPercentage ?? 0}% ({sp?.completionStatus ?? 'INCOMPLETE'})
            </Badge>
          </div>
          <div className="w-full h-2 bg-[var(--color-surface-secondary)] rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--color-primary)] transition-all"
              style={{ width: `${sp?.completionPercentage ?? 0}%` }}
            />
          </div>
          <div className="space-y-2 text-xs">
            <div>
              <p className="text-[var(--color-text-secondary)] mb-1">
                Completed Sections
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(sp?.completedSections ?? []).length > 0 ? (
                  sp!.completedSections.map((s) => (
                    <Badge key={s} variant="success">
                      {s}
                    </Badge>
                  ))
                ) : (
                  <span className="text-[var(--color-text-muted)]">None</span>
                )}
              </div>
            </div>
            <div>
              <p className="text-[var(--color-text-secondary)] mb-1">
                Pending Sections
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(sp?.pendingSections ?? []).length > 0 ? (
                  sp!.pendingSections.map((s) => (
                    <Badge key={s} variant="warning">
                      {s}
                    </Badge>
                  ))
                ) : (
                  <span className="text-[var(--color-text-muted)]">None</span>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Edit Account & Profile Modal */}
      <Modal
        open={editOpen}
        onClose={() => onEditOpenChange(false)}
        title="Edit Student Account & Profile"
        description="Update account status, verification flags, personal details, location, and academic baseline."
      >
        <form onSubmit={handleSave} className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
            <Select
              label="Account Status"
              value={accountStatus}
              onChange={(e) => setAccountStatus(e.target.value)}
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="PENDING_VERIFICATION">PENDING_VERIFICATION</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="DEACTIVATED">DEACTIVATED</option>
            </Select>
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@example.com"
            />
            <Input
              label="Mobile Number (E.164)"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              placeholder="+919876543210"
            />
          </div>

          <div className="flex flex-wrap gap-6 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={mobileVerified}
                onChange={(e) => setMobileVerified(e.target.checked)}
              />
              Mobile Verified
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={emailVerified}
                onChange={(e) => setEmailVerified(e.target.checked)}
              />
              Email Verified
            </label>
          </div>

          {accountStatus === 'SUSPENDED' && (
            <Input
              label="Suspension Reason"
              value={suspensionReason}
              onChange={(e) => setSuspensionReason(e.target.value)}
              placeholder="Reason for suspension"
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Date of Birth"
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
            />
            <Select
              label="Gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
            >
              <option value="">Not specified</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
              <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
            </Select>
            <Input
              label="Preferred Language"
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
              placeholder="en"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Country"
              value={countryId}
              onChange={(e) => setCountryId(e.target.value)}
            >
              <option value="">Select country</option>
              {lookups?.countries.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select
              label="Residential State"
              value={stateId}
              onChange={(e) => {
                setStateId(e.target.value);
                setDistrictId('');
                setCityId('');
              }}
            >
              <option value="">Select state</option>
              {lookups?.states.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Select
              label="District"
              value={districtId}
              onChange={(e) => {
                setDistrictId(e.target.value);
                setCityId('');
              }}
              disabled={!stateId}
            >
              <option value="">Select district</option>
              {locationQuery.data?.districts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
            <Select
              label="City"
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              disabled={!stateId}
            >
              <option value="">Select city</option>
              {locationQuery.data?.cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select
              label="Domicile State"
              value={domicileStateId}
              onChange={(e) => setDomicileStateId(e.target.value)}
            >
              <option value="">Select domicile state</option>
              {lookups?.states.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <Input
              label="Postal Code"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="560001"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Current Education Level"
              value={currentEducationLevelId}
              onChange={(e) => setCurrentEducationLevelId(e.target.value)}
            >
              <option value="">Select level</option>
              {lookups?.educationLevels.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </Select>
            <Select
              label="Highest Qualification"
              value={highestQualificationId}
              onChange={(e) => setHighestQualificationId(e.target.value)}
            >
              <option value="">Select qualification</option>
              {lookups?.qualifications.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.name}
                </option>
              ))}
            </Select>
            <Select
              label="Current Stream"
              value={currentStreamId}
              onChange={(e) => setCurrentStreamId(e.target.value)}
            >
              <option value="">Select stream</option>
              {lookups?.streams.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--color-border)]">
            <Button
              variant="outline"
              onClick={() => onEditOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
