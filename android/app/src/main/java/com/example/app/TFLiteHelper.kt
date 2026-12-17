package com.example.app

import android.content.Context
import org.tensorflow.lite.Interpreter
import java.nio.ByteBuffer
import java.nio.ByteOrder

class TFLiteHelper(context: Context) {

    private var interpreter: Interpreter

    init {
        val model = context.assets.open("cardamom_model.tflite").readBytes()
        val buffer = ByteBuffer.allocateDirect(model.size)
        buffer.order(ByteOrder.nativeOrder())
        buffer.put(model)

        interpreter = Interpreter(buffer)
    }

    fun predict(input: FloatArray): FloatArray {
        val output = Array(1) { FloatArray(3) } // adjust later
        interpreter.run(input, output)
        return output[0]
    }
}