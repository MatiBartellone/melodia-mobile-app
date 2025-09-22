package com.anonymous.mobile

import android.app.Application
import com.facebook.react.ReactApplication
import com.facebook.react.ReactNativeHost
import com.facebook.react.PackageList
import com.facebook.react.ReactPackage
import expo.modules.ApplicationLifecycleDispatcher
import expo.modules.ReactNativeHostWrapper

class MainApplication : Application(), ReactApplication {

  // Creamos el ReactNativeHost "interno" con la configuración de JS
  private val internalReactNativeHost: ReactNativeHost by lazy {
    object : ReactNativeHost(this) {
      override fun getUseDeveloperSupport(): Boolean {
        return BuildConfig.DEBUG
      }

      override fun getPackages(): MutableList<ReactPackage> {
        return PackageList(this).packages
      }

      override fun getJSMainModuleName(): String {
        return "index"
      }
    }
  }

  // Exponemos la propiedad que ReactApplication exige, envuelta para que Expo modules funcionen
  override val reactNativeHost: ReactNativeHost
    get() = ReactNativeHostWrapper(this, internalReactNativeHost)

  override fun onCreate() {
    super.onCreate()
    ApplicationLifecycleDispatcher.onApplicationCreate(this)
  }
}
