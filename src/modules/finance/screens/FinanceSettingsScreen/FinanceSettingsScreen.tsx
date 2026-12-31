import React, {useCallback, useEffect, useState} from 'react';
import {Platform, ScrollView, StyleSheet} from 'react-native';
import FinanceScreenIntro from '../../components/FinanceScreenIntro/FinanceScreenIntro';
import {NavigationProp, ParamListBase, useIsFocused} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Button, Card, RadioButton, Text, TextInput} from 'react-native-paper';
import {FinanceLocalService} from '../../infrastructure/finance-local-service';
import {FinanceBackupService} from '../../infrastructure/finance-backup-service';
import type {FinanceBackup} from '../../infrastructure/finance-backup-service';
import FinanceFormModal from '../../components/FinanceFormModal/FinanceFormModal';
import {getPayCycleRangeForInstant} from '../../domain/periods';
import {asISODateTime} from '../../domain/types';
import {formatFinanceDate, formatLocalDate, formatMoneyMGA} from '../../format-finance';
import type {FinancialAccount} from '../../domain/types';
import type {FinanceSettings} from '../../infrastructure/finance-local-service';

type Props = {navigation: NavigationProp<ParamListBase>};

export default function FinanceSettingsScreen({navigation}: Props) {
  const focused = useIsFocused();
  const [settings, setSettings] = useState<FinanceSettings>({
    payDay: 25,
    timeZone: 'Indian/Antananarivo',
    expectedSalaryMGA: null,
    salaryAccountId: null,
    essentialMonthlyMGA: null,
  });
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [payDay, setPayDay] = useState('25');
  const [salary, setSalary] = useState('');
  const [salaryAccountId, setSalaryAccountId] = useState('');
  const [essentialMonthly, setEssentialMonthly] = useState('');
  const [message, setMessage] = useState('');
  const [isExportingBackup, setIsExportingBackup] = useState(false);
  const [backupMessage, setBackupMessage] = useState('');
  const [isPickingBackup, setIsPickingBackup] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<FinanceBackup | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreError, setRestoreError] = useState('');
  const [backupMessageKind, setBackupMessageKind] = useState<'success' | 'info' | 'error'>('info');

  const load = useCallback(async () => {
    const [nextSettings, nextAccounts] = await Promise.all([
      FinanceLocalService.getSettings(),
      FinanceLocalService.getAccounts(),
    ]);
    setSettings(nextSettings);
    setAccounts(nextAccounts);
    setPayDay(String(nextSettings.payDay));
    setSalary(nextSettings.expectedSalaryMGA === null ? '' : String(nextSettings.expectedSalaryMGA));
    setSalaryAccountId(nextSettings.salaryAccountId ?? '');
    setEssentialMonthly(nextSettings.essentialMonthlyMGA === null ? '' : String(nextSettings.essentialMonthlyMGA));
  }, []);

  useEffect(() => {
    if (focused) {
      load().catch(() => setMessage('Impossible de charger les paramètres.'));
    }
  }, [focused, load]);

  const save = async () => {
    const parsedDay = Number(payDay);
    const normalizedSalary = salary.replace(/[\s\u00a0]/g, '');
    const parsedSalary = normalizedSalary === '' ? null : Number(normalizedSalary);
    const normalizedEssential = essentialMonthly.replace(/[\s\u00a0]/g, '');
    const parsedEssential = normalizedEssential === '' ? null : Number(normalizedEssential);
    if (!/^\d+$/.test(payDay) || parsedDay < 1 || parsedDay > 31) {
      setMessage('Le jour de paie doit être compris entre 1 et 31.');
      return;
    }
    if (parsedSalary !== null && (!/^\d+$/.test(normalizedSalary) || !Number.isSafeInteger(parsedSalary))) {
      setMessage('Le salaire attendu doit être un montant entier en ariary.');
      return;
    }
    if (parsedEssential !== null && (!/^\d+$/.test(normalizedEssential) || !Number.isSafeInteger(parsedEssential) || parsedEssential <= 0)) {
      setMessage('Le budget essentiel mensuel doit être un entier positif ou rester vide.');
      return;
    }
    try {
      const saved = await FinanceLocalService.saveSettings({
        ...settings,
        payDay: parsedDay,
        expectedSalaryMGA: parsedSalary,
        salaryAccountId: salaryAccountId || null,
        essentialMonthlyMGA: parsedEssential,
      });
      setSettings(saved);
      setMessage('Paramètres enregistrés. Le salaire prévu ne modifie pas les soldes.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Enregistrement impossible.');
    }
  };

  const exportBackup = async () => {
    setBackupMessage('');
    setBackupMessageKind('info');
    setIsExportingBackup(true);
    try {
      const result = await FinanceBackupService.exportBackup();
      setBackupMessageKind(result === 'saved' ? 'success' : 'info');
      setBackupMessage(result === 'saved'
        ? 'Sauvegarde Finance enregistrée.'
        : 'Export annulé.');
    } catch (error) {
      setBackupMessageKind('error');
      setBackupMessage(error instanceof Error
        ? error.message
        : 'Impossible de créer la sauvegarde Finance.');
    } finally {
      setIsExportingBackup(false);
    }
  };

  const pickBackup = async () => {
    setBackupMessage('');
    setBackupMessageKind('info');
    setRestoreError('');
    setIsPickingBackup(true);
    try {
      const backup = await FinanceBackupService.pickBackup();
      setPendingBackup(backup);
      if (!backup) {
        setBackupMessage('Restauration annulée.');
      }
    } catch (error) {
      setBackupMessageKind('error');
      setBackupMessage(error instanceof Error ? error.message : 'Impossible de lire cette sauvegarde.');
    } finally {
      setIsPickingBackup(false);
    }
  };

  const restoreBackup = async () => {
    if (!pendingBackup || isRestoring) {
      return;
    }
    setRestoreError('');
    setIsRestoring(true);
    try {
      await FinanceBackupService.restoreBackup(pendingBackup);
    } catch (error) {
      setRestoreError(error instanceof Error ? error.message : 'Restauration impossible.');
      setIsRestoring(false);
      return;
    }
    setPendingBackup(null);
    setIsRestoring(false);
    setMessage('');
    setBackupMessageKind('success');
    setBackupMessage('Sauvegarde restaurée. Tes données Finance ont été remplacées.');
    load().catch(() => setMessage('Impossible de charger les paramètres.'));
  };

  const cycle = getPayCycleRangeForInstant(asISODateTime(new Date()), settings.payDay, settings.timeZone);
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="headlineSmall" style={styles.title}>Paramètres Finance</Text>
        <FinanceScreenIntro text="Renseigne ici ton jour de paie et ton salaire prévu pour suivre ton cycle, et exporte ou restaure une sauvegarde de tes données Finance." />
        <Card style={styles.card}>
          <Card.Content style={styles.form}>
            <Text variant="titleMedium">Cycle de paie</Text>
            <TextInput label="Jour habituel de paie (1–31)" value={payDay} onChangeText={setPayDay} keyboardType="number-pad" mode="outlined" />
            <TextInput label="Salaire mensuel attendu (Ar, facultatif)" value={salary} onChangeText={setSalary} keyboardType="number-pad" mode="outlined" />
            <TextInput label="Dépenses essentielles / mois (Ar)" value={essentialMonthly} onChangeText={setEssentialMonthly} keyboardType="number-pad" mode="outlined" />
            <Text variant="bodySmall" style={styles.muted}>
              Le salaire attendu est une prévision. Il ne crédite aucun compte avant confirmation d’un encaissement.
            </Text>
            <Text variant="titleSmall">Compte destinataire prévu</Text>
            <RadioButton.Group value={salaryAccountId} onValueChange={setSalaryAccountId}>
              <RadioButton.Item label="À choisir plus tard" value="" />
              {accounts.filter(account => account.active).map(account => (
                <RadioButton.Item key={account.id} label={account.name} value={account.id} />
              ))}
            </RadioButton.Group>
            {settings.expectedSalaryMGA !== null ? (
              <Text style={styles.muted}>Référence actuelle : {formatMoneyMGA(settings.expectedSalaryMGA)}</Text>
            ) : null}
            {message ? <Text style={styles.message}>{message}</Text> : null}
            <Button mode="contained" onPress={save}>Enregistrer</Button>
          </Card.Content>
        </Card>
        <Card style={styles.card}>
          <Card.Content>
            <Text variant="titleMedium">Période en cours</Text>
            <Text style={styles.muted}>
              {formatLocalDate(cycle.startInclusive, settings.timeZone)} → {formatLocalDate(
                new Date(Date.parse(cycle.endExclusive) - 1).toISOString(),
                settings.timeZone,
              )}
            </Text>
            <Text variant="bodySmall" style={styles.muted}>
              Prochaine paie attendue le {formatLocalDate(cycle.endExclusive, settings.timeZone)} : {settings.expectedSalaryMGA === null ? 'salaire non renseigné' : formatMoneyMGA(settings.expectedSalaryMGA)}
            </Text>
            <Text variant="bodySmall" style={styles.muted}>Tes enveloppes, ton accueil et tes analyses suivent ce cycle. Si tu changes le jour de paie, ses dates se recalculent et tes enveloppes sont conservées.</Text>
          </Card.Content>
        </Card>
        {Platform.OS === 'android' ? (
          <Card style={styles.card}>
            <Card.Content style={styles.form}>
              <Text variant="titleMedium">Sauvegarde Finance</Text>
              <Text variant="bodySmall" style={styles.muted}>
                Exporte les données Finance dans un fichier JSON lisible. Le fichier n’est pas chiffré ; choisis un emplacement sûr.
              </Text>
              <Button
                mode="outlined"
                icon="content-save-outline"
                loading={isExportingBackup}
                disabled={isExportingBackup || isPickingBackup}
                onPress={exportBackup}>
                Exporter une sauvegarde
              </Button>
              <Text variant="bodySmall" style={styles.muted}>
                Sur un nouveau téléphone, ou après une erreur, restaure un fichier exporté pour retrouver tes données.
              </Text>
              <Button
                mode="outlined"
                icon="backup-restore"
                loading={isPickingBackup}
                disabled={isExportingBackup || isPickingBackup}
                onPress={pickBackup}>
                Restaurer une sauvegarde
              </Button>
              {backupMessage ? (
                <Text style={backupMessageKind === 'error'
                  ? styles.error
                  : backupMessageKind === 'info'
                    ? styles.muted
                    : styles.message}>
                  {backupMessage}
                </Text>
              ) : null}
            </Card.Content>
          </Card>
        ) : null}
        <Button onPress={() => navigation.goBack()}>Retour</Button>
      </ScrollView>
      <FinanceFormModal
        visible={pendingBackup !== null}
        title="Restaurer cette sauvegarde ?"
        onDismiss={() => setPendingBackup(null)}
        dismissable={!isRestoring}
        error={restoreError}
        footer={(
          <>
            <Button disabled={isRestoring} onPress={() => setPendingBackup(null)}>Annuler</Button>
            <Button mode="contained" buttonColor="#B3261E" textColor="#FFFFFF" loading={isRestoring} disabled={isRestoring} onPress={restoreBackup}>
              Tout remplacer
            </Button>
          </>
        )}>
        {pendingBackup ? (
          <>
            <Text>Sauvegarde du {formatFinanceDate(pendingBackup.exportedAt)}</Text>
            <Text>
              Comptes : {pendingBackup.tables.financial_accounts.length}{'\n'}
              Opérations : {pendingBackup.tables.financial_transactions.length}{'\n'}
              Enveloppes : {pendingBackup.tables.finance_cycle_budgets.length}{'\n'}
              Objectifs d’épargne : {pendingBackup.tables.finance_savings_goals.length}
            </Text>
            <Text style={styles.error}>
              Toutes tes données Finance actuelles seront effacées et remplacées par ce fichier. Pour les garder, annule et exporte-les d’abord.
            </Text>
            <Text style={styles.muted}>
              Tes notes et tes roadmaps ne changent pas.
            </Text>
          </>
        ) : null}
      </FinanceFormModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: '#F5F7FA'},
  content: {padding: 16, paddingBottom: 24, gap: 12},
  title: {fontWeight: '700'},
  card: {backgroundColor: '#FFFFFF', borderRadius: 14},
  form: {gap: 12},
  muted: {color: '#687887'},
  message: {color: '#0A6637'},
  error: {color: '#B3261E'},
});
