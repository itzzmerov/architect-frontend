declare module "select-philippines-address" {
  import { ViewStyle, TextStyle } from "react-native";

  interface PhilippinesAddressProps {
    provinceLabel?: string;
    cityLabel?: string;
    barangayLabel?: string;
    onProvinceChange?: (province: string) => void;
    onCityChange?: (city: string) => void;
    onBarangayChange?: (barangay: string) => void;
    selectedProvince?: string;
    selectedCity?: string;
    selectedBarangay?: string;
    containerStyle?: ViewStyle;
    pickerStyle?: ViewStyle;
    pickerTextStyle?: TextStyle;
  }

  export const PhilippinesAddress: React.FC<PhilippinesAddressProps>;
}
