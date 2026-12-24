import React, {useCallback, useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {useIsFocused} from '@react-navigation/native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Button, Card, Dialog, Portal, SegmentedButtons, Text, TextInput} from 'react-native-paper';
import {FinanceLocalService} from '../../infrastructure/finance-local-service';
import {calculateAccountBalance} from '../../domain/calculations';
import {asISODateTime, FinancialAccountKind} from '../../domain/types';
import {asMoneyMGA} from '../../domain/money';
import {formatMoneyMGA} from '../../format-finance';
import {formatLocalDate} from '../../format-finance';
import type {FinancialAccount} from '../../domain/types';

const accountKinds = [
  {value: 'cash', label: 'Espèces'},
  {value: 'bank', label: 'Banque'},
  {value: 'mobile-money', label: 'Mobile Money'},
  {value: 'business', label: 'Professionnel'},
  {value: 'custom', label: 'Autre'},
];

export default function FinanceAccountsScreen() {
  const focused = useIsFocused();
  const [accounts, setAccounts] = useState<FinancialAccount[]>([]);
  const [transactions, setTransactions] = useState<Awaited<ReturnType<typeof FinanceLocalService.getTransactions>>>([]);
  const [visible, setVisible] = useState(false);
  const [confirmingAccount, setConfirmingAccount] = useState<FinancialAccount | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<FinancialAccountKind>('cash');
  const [openingBalance, setOpeningBalance] = useState('');
  const [openingDate, setOpeningDate] = useState(new Date());
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [nextAccounts, nextTransactions] = await Promise.all([
      FinanceLocalService.getAccounts(),
      FinanceLocalService.getTransactions(),
    ]);
    setAccounts(nextAccounts);
    setTransactions(nextTransactions);
  }, []);

  useEffect(() => {
    if (focused) {
      load().catch(loadError => setError(loadError instanceof Error ? loadError.message : 'Chargement impossible.'));
    }
  }, [focused, load]);

  const save = async () => {
    setError('');
    const normalized = openingBalance.replace(/[\s\u00a0]/g, '');
    const parsed = normalized === '' ? null : Number(normalized);
    if (!confirmingAccount && !name.trim()) {
      setError('Donne un nom au compte.');
      return;
    }
    if (confirmingAccount && parsed === null) {
      setError('Renseigne le solde d’ouverture à confirmer.');
      return;
    }
    if (parsed !== null && (!Number.isSafeInteger(parsed) || parsed < 0)) {
      setError('Le solde doit être un entier d’ariary positif ou nul.');
      return;
    }
    setBusy(true);
    try {
      if (confirmingAccount && parsed !== null) {
        await FinanceLocalService.confirmAccountOpeningBalance({
          accountId: confirmingAccount.id,
          openingBalanceMGA: parsed,
          openingAt: asISODateTime(openingDate),
        });
      } else {
        await FinanceLocalService.createAccount({
          name: name.trim(),
          kind,
          openingBalanceMGA: parsed === null ? null : asMoneyMGA(parsed),
          openingAt: parsed === null ? null : asISODateTime(openingDate),
          active: true,
        });
      }
      setName('');
      setOpeningBalance('');
      setOpeningDate(new Date());
      setConfirmingAccount(null);
      setVisible(false);
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Enregistrement impossible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="headlineSmall" style={styles.title}>Comptes</Text>
        <Text style={styles.subtitle}>Un solde s’affiche uniquement après confirmation d’un solde d’ouverture daté.</Text>
        <Button mode="contained" icon="plus" onPress={() => {
          setConfirmingAccount(null);
          setError('');
          setVisible(true);
        }}>Ajouter un compte</Button>
        {accounts.length ? accounts.map(account => {
          const balance = calculateAccountBalance(account, transactions);
          return (
            <Card key={account.id} style={styles.card}>
              <Card.Content>
                <View style={styles.row}>
                  <Text variant="titleMedium">{account.name}</Text>
                  <Text variant="titleMedium">
                    {balance.status === 'known' ? formatMoneyMGA(balance.amountMGA) : 'À renseigner'}
                  </Text>
                </View>
                <Text style={styles.subtitle}>{accountKinds.find(item => item.value === account.kind)?.label ?? 'Autre'}{account.active ? '' : ' · archivé'}</Text>
                {account.openingAt ? <Text variant="bodySmall" style={styles.subtitle}>Solde d’ouverture au {account.openingAt.slice(0, 10)}</Text> : null}
                {account.openingBalanceMGA === null && account.openingAt === null ? (
                  <Button onPress={() => {
                    setConfirmingAccount(account);
                    setOpeningBalance('');
                    setOpeningDate(new Date());
                    setError('');
                    setVisible(true);
                  }}>Confirmer le solde d’ouverture</Button>
                ) : null}
              </Card.Content>
            </Card>
          );
        }) : <Card style={styles.card}><Card.Content><Text>Aucun compte. Les soldes historiques ne sont pas ajoutés automatiquement.</Text></Card.Content></Card>}
      </ScrollView>
      <Portal>
        <Dialog visible={visible} onDismiss={() => setVisible(false)}>
          <Dialog.Title>{confirmingAccount ? `Solde d’ouverture · ${confirmingAccount.name}` : 'Nouveau compte'}</Dialog.Title>
          <Dialog.Content>
            {!confirmingAccount ? <>
              <TextInput label="Nom" value={name} onChangeText={setName} mode="outlined" />
              <Text style={styles.fieldLabel}>Type</Text>
              <SegmentedButtons value={kind} onValueChange={value => setKind(value as FinancialAccountKind)} buttons={accountKinds} />
            </> : null}
            <TextInput
              label={confirmingAccount ? 'Solde d’ouverture confirmé (Ar)' : 'Solde d’ouverture confirmé (Ar, facultatif)'}
              value={openingBalance}
              onChangeText={setOpeningBalance}
              keyboardType="number-pad"
              mode="outlined"
              style={styles.input}
            />
            {openingBalance.trim() ? (
              <>
                <Text variant="bodySmall" style={styles.subtitle}>Date du solde d’ouverture</Text>
                <Button mode="outlined" onPress={() => setDatePickerVisible(true)}>
                  {formatLocalDate(openingDate.toISOString())}
                </Button>
              </>
            ) : null}
            <Text variant="bodySmall" style={styles.subtitle}>
              {confirmingAccount
                ? 'Indique le solde à la date choisie. Les opérations antérieures à cette date sont déjà comprises dans ce solde.'
                : 'Si tu saisis un solde, il sera daté d’aujourd’hui. Sinon, le solde restera « À renseigner ».'}
            </Text>
            {error ? <Text style={styles.error}>{error}</Text> : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setVisible(false)}>Annuler</Button>
            <Button loading={busy} disabled={busy} onPress={save}>Enregistrer</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      {datePickerVisible ? (
        <DateTimePicker
          value={openingDate}
          mode="date"
          onChange={(event, selectedDate) => {
            setDatePickerVisible(false);
            if (event.type === 'set' && selectedDate) {
              setOpeningDate(selectedDate);
            }
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {flex: 1, backgroundColor: '#F5F7FA'},
  content: {padding: 16, paddingBottom: 24, gap: 12},
  title: {fontWeight: '700'},
  subtitle: {color: '#687887'},
  card: {backgroundColor: '#FFFFFF', borderRadius: 14},
  row: {flexDirection: 'row', justifyContent: 'space-between', gap: 12},
  fieldLabel: {marginTop: 14, marginBottom: 8},
  input: {marginTop: 12},
  error: {color: '#B3261E', marginTop: 8},
});
