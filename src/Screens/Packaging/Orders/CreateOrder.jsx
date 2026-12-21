import React, { useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import BackHeader from '../../../components/BackHeader/BackHeader';
import Colors from '../../../themes/colors';
import { INPUT_HEIGHT, INPUT_RADIUS } from '../../../themes/metrics';
import { FontFamily, FontSize } from '../../../themes/typography';
import AppLayout from '../../../components/AppLayout/AppLayout';

const CreateOrder = ({ navigation }) => {
  const [formData, setFormData] = useState({
    customerName: '',
    productType: '',
    quantity: '',
    specifications: '',
    materialType: '',
    dimensions: '',
    colorPrint: '',
    dueDate: '',
    priority: 'Medium',
    unitPrice: '',
  });

  const priorities = ['Low', 'Medium', 'High'];

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = () => {
    if (
      !formData.customerName ||
      !formData.productType ||
      !formData.quantity ||
      !formData.dueDate
    ) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    Alert.alert('Success', 'Order created successfully!', [
      {
        text: 'OK',
        onPress: () => navigation.goBack(),
      },
    ]);
  };

  return (
    <AppLayout>
    <View style={styles.container}>
      <BackHeader navigation={navigation} title="Create New Order" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Customer Information Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customer Information</Text>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              Customer Name <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Enter customer name"
              placeholderTextColor={Colors.placeHolderColor}
              value={formData.customerName}
              onChangeText={(value) =>
                handleInputChange('customerName', value)
              }
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              Product Type <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Rigid Boxes, Blister Packaging"
              placeholderTextColor={Colors.placeHolderColor}
              value={formData.productType}
              onChangeText={(value) => handleInputChange('productType', value)}
            />
          </View>
        </View>

        {/* Order Details Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Order Details</Text>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              Quantity <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Enter quantity"
              placeholderTextColor={Colors.placeHolderColor}
              keyboardType="number-pad"
              value={formData.quantity}
              onChangeText={(value) => handleInputChange('quantity', value)}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Unit Price</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter unit price"
              placeholderTextColor={Colors.placeHolderColor}
              keyboardType="decimal-pad"
              value={formData.unitPrice}
              onChangeText={(value) => handleInputChange('unitPrice', value)}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>
              Due Date <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={Colors.placeHolderColor}
              value={formData.dueDate}
              onChangeText={(value) => handleInputChange('dueDate', value)}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Priority</Text>
            <View style={styles.priorityContainer}>
              {priorities.map((priority) => (
                <TouchableOpacity
                  key={priority}
                  style={[
                    styles.priorityButton,
                    formData.priority === priority &&
                      styles.priorityButtonActive,
                  ]}
                  onPress={() => handleInputChange('priority', priority)}
                >
                  <Text
                    style={[
                      styles.priorityText,
                      formData.priority === priority &&
                        styles.priorityTextActive,
                    ]}
                  >
                    {priority}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Product Specifications Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Product Specifications</Text>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Material Type</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Kraft Paper, Plastic Coating"
              placeholderTextColor={Colors.placeHolderColor}
              value={formData.materialType}
              onChangeText={(value) =>
                handleInputChange('materialType', value)
              }
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Dimensions</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., 100mm x 150mm x 50mm"
              placeholderTextColor={Colors.placeHolderColor}
              value={formData.dimensions}
              onChangeText={(value) => handleInputChange('dimensions', value)}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Color Print</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., 4-Color CMYK"
              placeholderTextColor={Colors.placeHolderColor}
              value={formData.colorPrint}
              onChangeText={(value) => handleInputChange('colorPrint', value)}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Specifications</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Enter additional specifications"
              placeholderTextColor={Colors.placeHolderColor}
              multiline
              numberOfLines={4}
              value={formData.specifications}
              onChangeText={(value) =>
                handleInputChange('specifications', value)
              }
            />
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.submitButton}
            onPress={handleSubmit}
          >
            <MaterialCommunityIcons
              name="check-circle"
              size={18}
              color={Colors.white}
            />
            <Text style={styles.submitButtonText}>Create Order</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
    </AppLayout>
  );
};

export default CreateOrder;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  section: {
    backgroundColor: Colors.cardColor,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontFamily: FontFamily.semiBold,
    color: Colors.TitleColor,
    marginBottom: 14,
  },
  formGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.semiBold,
    color: Colors.lableColor,
    marginBottom: 6,
  },
  required: {
    color: Colors.requiredColor,
  },
  input: {
    backgroundColor: Colors.inputBg,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: INPUT_RADIUS,
    paddingHorizontal: 12,
    paddingVertical: 10,
    // Same size as every other screen's input / dropdown
    minHeight: INPUT_HEIGHT,
    fontSize: FontSize.sm,
    fontFamily: FontFamily.regular,
    color: Colors.textPrimary,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  priorityContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  priorityButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    alignItems: 'center',
  },
  priorityButtonActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  priorityText: {
    fontSize: FontSize.sm,
    fontFamily: FontFamily.semiBold,
    color: Colors.lableColor,
  },
  priorityTextActive: {
    color: Colors.white,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
    marginBottom: 30,
  },
  submitButton: {
    flex: 1,
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  submitButtonText: {
    fontSize: FontSize.md,
    fontFamily: FontFamily.semiBold,
    color: Colors.white,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: Colors.neutral.border,
    borderRadius: 8,
    paddingVertical: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: FontSize.md,
    fontFamily: FontFamily.semiBold,
    color: Colors.textPrimary,
  },
});
