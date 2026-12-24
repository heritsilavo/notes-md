package com.notemd.financebackup

import android.app.Activity
import android.content.Intent
import android.net.Uri
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.IOException

class FinanceBackupExportModule(
  private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext), ActivityEventListener {
  private var pendingPromise: Promise? = null
  private var pendingJson: String? = null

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

  override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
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
  }
}
