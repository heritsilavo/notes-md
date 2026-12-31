package com.notemd.financebackup

import android.app.Activity
import android.content.Intent
import android.net.Uri
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.ByteArrayOutputStream
import java.io.IOException

class FinanceBackupExportModule(
  private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext), ActivityEventListener {
  private var pendingPromise: Promise? = null
  private var pendingJson: String? = null
  private var pendingOpenPromise: Promise? = null

  init {
    reactContext.addActivityEventListener(this)
  }

  override fun getName(): String = "FinanceBackupExport"

  @ReactMethod
  fun exportJson(fileName: String, json: String, promise: Promise) {
    if (pendingPromise != null) {
      promise.reject("FINANCE_BACKUP_IN_PROGRESS", "Un export Finance est déjà en cours.")
      return
    }

    val activity = currentActivity
    if (activity == null) {
      promise.reject("FINANCE_BACKUP_NO_ACTIVITY", "Impossible d’ouvrir le sélecteur de fichier.")
      return
    }

    val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
      addCategory(Intent.CATEGORY_OPENABLE)
      type = "application/json"
      putExtra(Intent.EXTRA_TITLE, fileName)
    }

    pendingPromise = promise
    pendingJson = json
    try {
      activity.startActivityForResult(intent, REQUEST_CODE)
    } catch (error: Exception) {
      pendingPromise = null
      pendingJson = null
      promise.reject("FINANCE_BACKUP_PICKER_FAILED", "Impossible d’ouvrir le sélecteur de fichier.", error)
    }
  }

  /** Ouvre le sélecteur système et rend le texte du fichier choisi, ou null en cas d’annulation. */
  @ReactMethod
  fun openJson(promise: Promise) {
    if (pendingOpenPromise != null) {
      promise.reject("FINANCE_BACKUP_IN_PROGRESS", "Un fichier est déjà en cours de sélection.")
      return
    }

    val activity = currentActivity
    if (activity == null) {
      promise.reject("FINANCE_BACKUP_NO_ACTIVITY", "Impossible d’ouvrir le sélecteur de fichier.")
      return
    }

    // Certains fournisseurs n’associent pas application/json aux fichiers .json : le contenu est validé ensuite.
    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
      addCategory(Intent.CATEGORY_OPENABLE)
      type = "*/*"
    }

    pendingOpenPromise = promise
    try {
      activity.startActivityForResult(intent, OPEN_REQUEST_CODE)
    } catch (error: Exception) {
      pendingOpenPromise = null
      promise.reject("FINANCE_BACKUP_PICKER_FAILED", "Impossible d’ouvrir le sélecteur de fichier.", error)
    }
  }

  private fun handleOpenResult(resultCode: Int, data: Intent?) {
    val promise = pendingOpenPromise ?: return
    pendingOpenPromise = null
    if (resultCode != Activity.RESULT_OK) {
      promise.resolve(null)
      return
    }

    val uri: Uri? = data?.data
    if (uri == null) {
      promise.reject("FINANCE_BACKUP_NO_URI", "Aucun fichier n’a été choisi.")
      return
    }

    Thread({
      try {
        val input = reactContext.contentResolver.openInputStream(uri)
          ?: throw IOException("Impossible d’ouvrir le fichier choisi.")
        val output = ByteArrayOutputStream()
        val tooLarge = input.use {
          val buffer = ByteArray(8192)
          var read = it.read(buffer)
          while (read != -1 && output.size() <= MAX_OPEN_BYTES) {
            output.write(buffer, 0, read)
            read = it.read(buffer)
          }
          output.size() > MAX_OPEN_BYTES
        }
        if (tooLarge) {
          promise.reject("FINANCE_BACKUP_TOO_LARGE", "Ce fichier est trop volumineux pour une sauvegarde Finance.")
        } else {
          promise.resolve(output.toString("UTF-8"))
        }
      } catch (error: Exception) {
        promise.reject("FINANCE_BACKUP_READ_FAILED", "Impossible de lire le fichier choisi.", error)
      }
    }, "FinanceBackupReader").start()
  }

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
    if (requestCode == OPEN_REQUEST_CODE) {
      handleOpenResult(resultCode, data)
      return
    }
    if (requestCode != REQUEST_CODE) {
      return
    }

    val promise = pendingPromise ?: return
    val json = pendingJson
    pendingPromise = null
    pendingJson = null
    if (resultCode != Activity.RESULT_OK) {
      promise.resolve(false)
      return
    }

    val uri: Uri? = data?.data
    if (uri == null) {
      promise.reject("FINANCE_BACKUP_NO_URI", "Le fichier de sauvegarde n’a pas été créé.")
      return
    }

    Thread({
      try {
        val output = reactContext.contentResolver.openOutputStream(uri, "w")
          ?: throw IOException("Impossible d’ouvrir le fichier choisi.")
        output.use {
          it.write(json?.toByteArray(Charsets.UTF_8)
            ?: throw IOException("Le contenu de la sauvegarde a expiré."))
          it.flush()
        }
        promise.resolve(true)
      } catch (error: Exception) {
        promise.reject("FINANCE_BACKUP_WRITE_FAILED", "Impossible d’écrire la sauvegarde Finance.", error)
      }
    }, "FinanceBackupExportWriter").start()
  }

  override fun onNewIntent(intent: Intent?) = Unit

  companion object {
    private const val REQUEST_CODE = 0xF417
    private const val OPEN_REQUEST_CODE = 0xF418
    private const val MAX_OPEN_BYTES = 32 * 1024 * 1024
  }
}
